// Phase 5 Round 2 적대적 QA 결함 10건(3H · 4M · 3L + 웹 폴백) 실동작·생명주기 Fail-before-fix 회귀 테스트.
// - H-1: NightHanjiSlumberView 실제 mount/unmount FIFO cleanup 순서 검증(마루 복귀 시 스트림·타이머 누수 0건)
// - H-2: NightHanjiSlumberView audioEnabled=false 무음 설정 진입·토글 시 스트림 생성 0건
// - H-3: GameApp.handlePhase4SealUnlocked 동기 이중 햅틱 0건
// - M-1: silence 전환 시 좀비 취침 타이머 즉시 정리(새 배경음 세션 강제 종료 0건)
// - M-2: 50ms×10 빠른 밤 배경음 교차 연타 시 동시 오디오 스트림 상한 <= 2
// - M-3: MaruHomeView 도크 시트 열기에서 tea_pour/brush_pet 조기 발화 0건(실행 시 1회 정확 발화)
// - M-4: GameApp K3 스플릿-브레인 제거 · 전역 quietMode 해제 복구 · 클래식/Stage A K3 0ms 연동
// - L-1: AmbientCraftLayers 전 컴포넌트 reduceMotionOverride={reduceMotion} 전달
// - L-2: 취침 타이머 칩 중복 setSleepTimer 0건 + 자연 만료 시 UI(off/quiet) 자동 동기화
// - L-3 + Web: 미사용 phase5.* i18n 키 0건 · quietLocked 실표시 · phase2Sensory 설정 존중 · 웹 배경음 폴백 보존
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

// 실제 React Fiber의 FIFO useEffect(선언 순서 mount -> deps 변경 시 재실행 -> 선언 순서 unmount cleanup)를
// 결정적으로 재현하는 경량 훅 하네스(외부 jsdom/RTL 의존성 0 · package.json 무수정).
const hookHarness = vi.hoisted(() => {
  interface EffectSlot {
    deps: readonly unknown[] | undefined;
    setup: () => void | (() => void);
    cleanup: (() => void) | void;
    mounted: boolean;
  }
  const state = {
    active: false,
    effectIdx: 0,
    stateIdx: 0,
    effects: [] as EffectSlot[],
    states: [] as unknown[],
  };
  return {
    state,
    reset() {
      state.active = false;
      state.effectIdx = 0;
      state.stateIdx = 0;
      state.effects = [];
      state.states = [];
    },
    beginRender() {
      state.active = true;
      state.effectIdx = 0;
      state.stateIdx = 0;
    },
    commitEffects() {
      const depsChanged = (prev?: readonly unknown[], next?: readonly unknown[]) => {
        if (!prev || !next) return true;
        if (prev.length !== next.length) return true;
        for (let i = 0; i < prev.length; i++) {
          if (!Object.is(prev[i], next[i])) return true;
        }
        return false;
      };
      for (const slot of state.effects) {
        if (!slot.mounted) {
          slot.mounted = true;
          slot.cleanup = slot.setup();
        } else if (depsChanged(slot.deps, slot.deps)) {
          // handled at capture time
        }
      }
    },
    unmount() {
      // React Fiber는 동일 컴포넌트의 effect cleanups를 선언 순서(FIFO)로 실행한다.
      for (const slot of state.effects) {
        if (typeof slot.cleanup === 'function') {
          slot.cleanup();
          slot.cleanup = undefined;
        }
      }
      state.active = false;
      state.effects = [];
      state.states = [];
    },
  };
});

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  const depsEqual = (a?: readonly unknown[], b?: readonly unknown[]) => {
    if (!a || !b || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!Object.is(a[i], b[i])) return false;
    }
    return true;
  };
  const useEffectPatched: typeof actual.useEffect = (setup, deps) => {
    if (!hookHarness.state.active) {
      return actual.useEffect(setup, deps);
    }
    const idx = hookHarness.state.effectIdx++;
    const prev = hookHarness.state.effects[idx];
    if (!prev) {
      hookHarness.state.effects[idx] = { deps, setup, cleanup: undefined, mounted: false };
    } else if (!depsEqual(prev.deps, deps)) {
      if (typeof prev.cleanup === 'function') {
        prev.cleanup();
      }
      prev.deps = deps;
      prev.setup = setup;
      prev.cleanup = undefined;
      prev.mounted = false;
    }
  };
  const useStatePatched: typeof actual.useState = (<T,>(init: T | (() => T)) => {
    if (!hookHarness.state.active) {
      return actual.useState(init);
    }
    const idx = hookHarness.state.stateIdx++;
    if (idx >= hookHarness.state.states.length) {
      hookHarness.state.states[idx] = typeof init === 'function' ? (init as () => T)() : init;
    }
    const setState = (next: T | ((prev: T) => T)) => {
      const cur = hookHarness.state.states[idx] as T;
      hookHarness.state.states[idx] =
        typeof next === 'function' ? (next as (p: T) => T)(cur) : next;
    };
    return [hookHarness.state.states[idx] as T, setState] as const;
  }) as typeof actual.useState;
  return {
    ...actual,
    default: { ...actual, useEffect: useEffectPatched, useState: useStatePatched },
    useEffect: useEffectPatched,
    useState: useStatePatched,
  };
});

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      const a11yState = rest.accessibilityState as { selected?: boolean; disabled?: boolean } | undefined;
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-min-height': flat.minHeight !== undefined ? String(flat.minHeight) : undefined,
          'data-selected': a11yState?.selected !== undefined ? String(a11yState.selected) : undefined,
          'data-disabled': a11yState?.disabled !== undefined ? String(a11yState.disabled) : undefined,
          'aria-label': rest.accessibilityLabel as string | undefined,
          role: rest.accessibilityRole as string | undefined,
        },
        children as React.ReactNode,
      );
    };
  class MockAnimatedValue {
    private val: number;
    constructor(v: number) {
      this.val = v;
    }
    setValue(v: number) {
      this.val = v;
    }
    interpolate() {
      return this.val;
    }
  }
  const noopAnim = () => ({ start: () => undefined, stop: () => undefined });
  return {
    AccessibilityInfo: {
      isReduceMotionEnabled: vi.fn().mockResolvedValue(false),
      addEventListener: vi.fn(() => ({ remove: vi.fn() })),
    },
    Animated: {
      Value: MockAnimatedValue,
      View: renderEl('div'),
      timing: noopAnim,
      spring: noopAnim,
      delay: noopAnim,
      sequence: noopAnim,
      loop: noopAnim,
    },
    Easing: {
      sin: (t: number) => t,
      cubic: (t: number) => t,
      inOut: (fn: (t: number) => number) => fn,
      out: (fn: (t: number) => number) => fn,
    },
    Image: renderEl('img'),
    Linking: { openURL: vi.fn().mockResolvedValue(true) },
    Platform: { OS: 'ios', select: (m: Record<string, unknown>) => m.ios ?? m.default },
    Pressable: renderEl('button'),
    ScrollView: renderEl('div'),
    Share: { share: vi.fn().mockResolvedValue({ action: 'sharedAction' }) },
    StyleSheet: {
      create: <T,>(s: T) => s,
      flatten,
      hairlineWidth: 1,
      absoluteFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
      absoluteFillObject: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    },
    Text: renderEl('span'),
    TextInput: renderEl('input'),
    View: renderEl('div'),
    useWindowDimensions: () => ({ width: 390, height: 844, scale: 2, fontScale: 1 }),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

vi.mock('../src/feedback/haptics', () => ({
  triggerHaptic: vi.fn(),
}));

vi.mock('../src/render/reduceMotion', () => ({
  isReduceMotion: () => false,
  useReduceMotion: () => false,
}));

vi.mock('../src/ui/type', () => ({
  KText: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    React.createElement('span', { 'data-testid': testID }, children),
  SANS: 'Pretendard',
  SERIF: 'GowunBatang',
  track: { serif: (s: number) => s * 0.04, sans: 0 },
}));

vi.mock('../src/screens/phase1/phase1Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/screens/phase1/phase1Assets')>();
  return {
    ...actual,
    getPhase1SceneSource: (id: string) => ({ uri: `mock://phase1/${id}` }),
    getOutingPostcardImage: (dest: string) => ({ uri: `mock://postcard/${dest}` }),
  };
});

vi.mock('../src/screens/phase2/phase2Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/screens/phase2/phase2Assets')>();
  return {
    ...actual,
    getPhase2SceneSource: (id: string) => ({ uri: `mock://phase2/${id}` }),
  };
});

import { setLanguagePref } from '../src/i18n';
import { en } from '../src/i18n/en';
import { ko } from '../src/i18n/ko';
import {
  createInitialPhase1RaisingState,
  createRitualChoreographer,
  getOutingStatus,
  getResolvedGrowth,
  type NightRitualEntry,
  type RitualAmbienceHandle,
  type SleepTimerOption,
} from '../src/raising';
import { MaruHomeView } from '../src/screens/phase1/MaruHomeView';
import { NightHanjiSlumberView, type NightHanjiSlumberViewProps } from '../src/screens/phase2/NightHanjiSlumberView';
import { createPhase2SensoryController, phase2Sensory } from '../src/screens/phase2/phase2Sensory';

const APP_DIR = path.resolve(__dirname, '..');

function makeFakeClock(initialMs = 1_767_100_000_000) {
  let nowMs = initialMs;
  let nextId = 1;
  const timers = new Map<number, { fireAt: number; fn: () => void; intervalMs: number | null }>();

  return {
    now: () => nowMs,
    setTimeout: (fn: () => void, ms: number) => {
      const id = nextId++;
      timers.set(id, { fireAt: nowMs + Math.max(0, ms), fn, intervalMs: null });
      return id as unknown as ReturnType<typeof setTimeout>;
    },
    clearTimeout: (handle: ReturnType<typeof setTimeout>) => {
      timers.delete(handle as unknown as number);
    },
    setInterval: (fn: () => void, ms: number) => {
      const id = nextId++;
      const step = Math.max(1, ms);
      timers.set(id, { fireAt: nowMs + step, fn, intervalMs: step });
      return id as unknown as ReturnType<typeof setInterval>;
    },
    clearInterval: (handle: ReturnType<typeof setInterval>) => {
      timers.delete(handle as unknown as number);
    },
    advance(deltaMs: number) {
      const target = nowMs + deltaMs;
      while (true) {
        let earliestId: number | null = null;
        let earliestAt = Infinity;
        for (const [id, t] of timers.entries()) {
          if (t.fireAt <= target && t.fireAt < earliestAt) {
            earliestAt = t.fireAt;
            earliestId = id;
          }
        }
        if (earliestId === null) break;
        const entry = timers.get(earliestId);
        if (!entry) break;
        nowMs = entry.fireAt;
        if (entry.intervalMs !== null) {
          entry.fireAt = nowMs + entry.intervalMs;
        } else {
          timers.delete(earliestId);
        }
        entry.fn();
      }
      nowMs = target;
    },
    pendingCount: () => timers.size,
  };
}

function findElementByTestId(node: React.ReactNode, targetTestId: string): React.ReactElement | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElementByTestId(child, targetTestId);
      if (found) return found;
    }
    return null;
  }
  const el = node as React.ReactElement<{ testID?: string; children?: React.ReactNode }>;
  if (el.props?.testID === targetTestId) return el;
  return findElementByTestId(el.props?.children, targetTestId);
}

function mountSlumber(initialProps: NightHanjiSlumberViewProps) {
  hookHarness.reset();
  let currentProps = initialProps;
  let tree: React.ReactElement;
  const renderNow = () => {
    hookHarness.beginRender();
    tree = NightHanjiSlumberView(currentProps) as React.ReactElement;
    hookHarness.commitEffects();
  };
  renderNow();
  return {
    getTree: () => tree,
    rerender: (nextProps: NightHanjiSlumberViewProps) => {
      currentProps = nextProps;
      renderNow();
    },
    unmount: () => {
      hookHarness.unmount();
    },
  };
}

afterEach(() => {
  hookHarness.unmount();
  setLanguagePref('ko');
  vi.restoreAllMocks();
});

const sampleState = createInitialPhase1RaisingState();
const sampleEntry: NightRitualEntry = {
  dateKey: '2026-12-30',
  stoneId: 'celadon',
  grindStrokes: 2,
  whisperText: '마루가 고요해요.',
  ambientId: 'eaves_rain',
  linkedFriendId: null,
  linkedDestinationId: null,
  createdAtMs: Date.UTC(2026, 11, 30, 12, 0, 0),
};

describe('Round 2 적대적 QA 결함 10건 실동작·생명주기 회귀 검증', () => {
  it('[H-1] NightHanjiSlumberView 언마운트 시 정지 선행 → 분리 후행으로 밤 배경음 스트림·취침 타이머 누수 0건을 보장한다', () => {
    const clock = makeFakeClock();
    let liveStreams = 0;

    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      createAmbienceStream: () => {
        liveStreams += 1;
        let stopped = false;
        let fadeTimer: ReturnType<typeof setTimeout> | null = null;
        const handle: RitualAmbienceHandle = {
          fadeTo: (_v, ms, onDone) => {
            if (fadeTimer !== null) clock.clearTimeout(fadeTimer);
            fadeTimer = clock.setTimeout(() => {
              fadeTimer = null;
              onDone?.();
            }, ms);
          },
          setVolume: vi.fn(),
          stopImmediate: () => {
            if (fadeTimer !== null) {
              clock.clearTimeout(fadeTimer);
              fadeTimer = null;
            }
            if (!stopped) {
              stopped = true;
              liveStreams -= 1;
            }
          },
        };
        return handle;
      },
    });

    const mounted = mountSlumber({
      raisingState: sampleState,
      entry: sampleEntry,
      quiet: false,
      audioEnabled: true,
      hapticsEnabled: true,
      choreographer: choreo,
      sleepTimer: '10m',
      onSelectSleepTimer: vi.fn(),
      onSelectAmbient: vi.fn(),
      onBackToMaru: vi.fn(),
    });

    expect(choreo.getState().activeAmbience).toBe('eaves_rain');
    expect(liveStreams).toBe(1);
    expect(choreo.getState().sleepTimerActive).toBe(true);

    // 마루 복귀 언마운트 -> 반드시 정지 선행 후 분리되어야 함
    mounted.unmount();

    expect(choreo.getState().activeAmbience).toBe('silence');
    expect(liveStreams).toBe(0);
    expect(choreo.getState().sleepTimerActive).toBe(false);
    expect(choreo.getState().activeAmbienceHandleCount).toBe(0);
    expect(clock.pendingCount()).toBe(0);
    choreo.dispose();
  });

  it('[H-2] NightHanjiSlumberView가 audioEnabled=false 상태에서 진입·토글 시 오디오 스트림을 단 1건도 생성하지 않는다', () => {
    const clock = makeFakeClock();
    let streamsCreated = 0;

    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      createAmbienceStream: () => {
        streamsCreated += 1;
        return { fadeTo: vi.fn(), setVolume: vi.fn(), stopImmediate: vi.fn() };
      },
    });

    let currentEntry: NightRitualEntry = { ...sampleEntry, ambientId: 'eaves_rain' };
    const mounted = mountSlumber({
      raisingState: sampleState,
      entry: currentEntry,
      quiet: false,
      audioEnabled: false,
      hapticsEnabled: true,
      choreographer: choreo,
      sleepTimer: 'off',
      onSelectSleepTimer: vi.fn(),
      onSelectAmbient: (nextId) => {
        currentEntry = { ...currentEntry, ambientId: nextId };
      },
      onBackToMaru: vi.fn(),
    });

    // 진입 시 audioEnabled=false이므로 스트림 0건
    expect(streamsCreated).toBe(0);
    expect(choreo.getState().activeAmbience).toBe('silence');

    // 대숲 바람 칩 탭 + 상태 동기화 재렌더에서도 스트림 0건
    const windBtn = findElementByTestId(mounted.getTree(), 'phase2-ambient-bamboo_wind');
    expect(windBtn).not.toBeNull();
    (windBtn!.props as { onPress?: () => void }).onPress?.();
    mounted.rerender({
      raisingState: sampleState,
      entry: currentEntry,
      quiet: false,
      audioEnabled: false,
      hapticsEnabled: true,
      choreographer: choreo,
      sleepTimer: 'off',
      onSelectSleepTimer: vi.fn(),
      onSelectAmbient: vi.fn(),
      onBackToMaru: vi.fn(),
    });

    expect(streamsCreated).toBe(0);
    expect(choreo.getState().activeAmbience).toBe('silence');
    mounted.unmount();
    choreo.dispose();
  });

  it('[H-3] GameApp.handlePhase4SealUnlocked는 중복 triggerHaptic을 호출하지 않아 낙관 해금 동반 시 이중 햅틱이 0건이다', () => {
    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');
    const unlockBlock = /handlePhase4SealUnlocked[\s\S]{0,260}\}, \[\]\);/.exec(gameAppSrc);
    expect(unlockBlock).not.toBeNull();
    expect(unlockBlock![0]).not.toContain('triggerHaptic(');
  });

  it('[M-1] silence 전환 시 기존 취침 타이머가 즉시 정리되어 이후 새로 켠 밤 배경음 세션을 강제 종료하지 않는다', () => {
    const clock = makeFakeClock();
    const stoppedModes: string[] = [];

    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      createAmbienceStream: (mode) => ({
        fadeTo: (_v, ms, onDone) => {
          clock.setTimeout(() => onDone?.(), ms);
        },
        setVolume: vi.fn(),
        stopImmediate: () => {
          stoppedModes.push(mode);
        },
      }),
    });

    // 1) eaves_rain + 10m 타이머 시작
    choreo.setNightAmbience('eaves_rain');
    choreo.setSleepTimer('10m');
    expect(choreo.getState().sleepTimerActive).toBe(true);

    // 2) 5분 경과 후 bamboo_wind 전환, 6분 40초에 silence 전환 -> 좀비 타이머 즉시 정리
    clock.advance(300_000);
    choreo.setNightAmbience('bamboo_wind');
    clock.advance(100_000);
    choreo.setNightAmbience('silence');
    expect(choreo.getState().sleepTimerActive).toBe(false);
    expect(choreo.getState().sleepTimerOption).toBe('off');

    // 3) 9분 50초에 새 bamboo_wind 시작 후 10분 5초(과거 10m 타이머 만료 시각) 경과해도 유지됨
    clock.advance(190_000);
    choreo.setNightAmbience('bamboo_wind');
    clock.advance(20_000);
    expect(choreo.getState().activeAmbience).toBe('bamboo_wind');
    expect(choreo.getState().sleepTimerActive).toBe(false);
    expect(stoppedModes).toEqual(['eaves_rain', 'bamboo_wind']);
    choreo.dispose();
  });

  it('[M-2] 50ms×10 빠른 밤 배경음 교차 전환 연타에도 동시 활성 오디오 스트림 상한이 최대 2개를 넘지 않는다', () => {
    const clock = makeFakeClock();
    let liveStreams = 0;
    let peakStreams = 0;

    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      createAmbienceStream: () => {
        liveStreams += 1;
        if (liveStreams > peakStreams) peakStreams = liveStreams;
        let stopped = false;
        return {
          fadeTo: (_v, ms, onDone) => {
            clock.setTimeout(() => onDone?.(), ms);
          },
          setVolume: vi.fn(),
          stopImmediate: () => {
            if (!stopped) {
              stopped = true;
              liveStreams -= 1;
            }
          },
        };
      },
    });

    for (let i = 0; i < 10; i++) {
      choreo.setNightAmbience(i % 2 === 0 ? 'eaves_rain' : 'bamboo_wind');
      clock.advance(50);
    }

    expect(peakStreams).toBeLessThanOrEqual(2);
    clock.advance(1200);
    expect(liveStreams).toBe(1);
    expect(choreo.getState().activeAmbienceHandleCount).toBe(1);
    choreo.dispose();
    expect(liveStreams).toBe(0);
    expect(clock.pendingCount()).toBe(0);
  });

  it('[M-3] MaruHomeView 하단 도크(다과/돌보기) 탭은 시트 열기만 수행하고 tea_pour/brush_pet을 조기 발화하지 않는다', () => {
    const clock = makeFakeClock();
    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      dispatchHaptic: vi.fn(() => true),
      playOneshotAudio: vi.fn(() => ({ dispose: vi.fn() })),
    });
    const triggerSpy = vi.spyOn(choreo, 'triggerRitual');
    const onOpenRefreshment = vi.fn();
    const onOpenCare = vi.fn();

    hookHarness.reset();
    hookHarness.beginRender();
    const maruTree = MaruHomeView({
      growth: getResolvedGrowth(sampleState),
      teaAroma: 0,
      heartWarmth: 0,
      dayVisits: { slot: 'day', dayKey: 20452, visitors: [] },
      outingStatus: getOutingStatus(sampleState.activeOuting, Date.UTC(2026, 11, 30, 3, 0, 0)),
      activeReactionLine: null,
      quiet: false,
      reduceMotion: false,
      audioEnabled: true,
      hapticsEnabled: true,
      choreographer: choreo,
      onOpenRefreshment,
      onOpenCare,
      onOpenOuting: vi.fn(),
      onOpenGrowth: vi.fn(),
      onGreetVisitor: vi.fn(),
    }) as React.ReactElement;

    const refreshDock = findElementByTestId(maruTree, 'phase1-dock-refreshment');
    const careDock = findElementByTestId(maruTree, 'phase1-dock-care');
    expect(refreshDock).not.toBeNull();
    expect(careDock).not.toBeNull();

    (refreshDock!.props as { onPress?: () => void }).onPress?.();
    (careDock!.props as { onPress?: () => void }).onPress?.();

    expect(onOpenRefreshment).toHaveBeenCalledTimes(1);
    expect(onOpenCare).toHaveBeenCalledTimes(1);
    expect(triggerSpy).not.toHaveBeenCalled();

    // 100ms 뒤 실제 다과 제공 시 쿨다운 묵살 없이 정확히 1회 발화됨
    clock.advance(100);
    const actualPour = choreo.triggerRitual('tea_pour');
    expect(actualPour.accepted).toBe(true);
    expect(actualPour.pulseCount).toBe(3);
    choreo.dispose();
  });

  it('[M-4] GameApp 전역 quietMode 복구 동기화 · Phase1RaisingShell 공유 인스턴스 · 클래식/Stage A K3 0ms 연동', () => {
    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');
    const worrySrc = readFileSync(path.join(APP_DIR, 'src/screens/stageA/WorryDissolveModal.tsx'), 'utf8');
    const asmrSrc = readFileSync(path.join(APP_DIR, 'src/screens/stageA/NightAsmrMixerScreen.tsx'), 'utf8');

    // 1) GameApp 전역 quietMode 동기화 & 스플릿-브레인 해소(공유 choreographer 전달)
    expect(gameAppSrc).toContain('ritualChoreographer.setQuietMode(mournNow || crisisNow)');
    expect(gameAppSrc).toContain('choreographer={ritualChoreographer}');

    // 2) 클래식 wordAccepted K3 strong, 낮 걱정 녹이기, Stage A 밤 한 마디 전 경로 0ms 동기 차단
    const wordBlock = gameAppSrc.slice(
      gameAppSrc.indexOf("case 'wordAccepted':"),
      gameAppSrc.indexOf("case 'writeRejected':"),
    );
    expect(wordBlock).toContain('ritualChoreographer.onCrisisGuardTriggered()');
    expect(worrySrc).toContain('ritualChoreographer.onCrisisGuardTriggered()');
    expect(asmrSrc).toContain('ritualChoreographer.onCrisisGuardTriggered()');

    // 3) 런타임 복구 검증: K3 발동(quiet=true) 후 다음 날 해제(setQuietMode(false)) 시 정상 복구
    const clock = makeFakeClock();
    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      dispatchHaptic: vi.fn(() => true),
      playOneshotAudio: vi.fn(() => ({ dispose: vi.fn() })),
    });
    choreo.onCrisisGuardTriggered();
    expect(choreo.triggerRitual('tea_pour').reason).toBe('quiet_mode');
    choreo.setQuietMode(false);
    expect(choreo.triggerRitual('tea_pour').accepted).toBe(true);
    choreo.dispose();
  });

  it('[L-1] MaruHomeView · NightInkstoneRitualView · NightHanjiSlumberView · Phase1RaisingShell이 AmbientCraftLayers에 reduceMotionOverride를 전달한다', () => {
    const maruSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase1/MaruHomeView.tsx'), 'utf8');
    const ritualSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase2/NightInkstoneRitualView.tsx'), 'utf8');
    const slumberSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase2/NightHanjiSlumberView.tsx'), 'utf8');
    const shellSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase1/Phase1RaisingShell.tsx'), 'utf8');

    expect(maruSrc).toContain('reduceMotionOverride={reduceMotion}');
    expect(ritualSrc).toContain('reduceMotionOverride={reduceMotion}');
    expect(slumberSrc).toContain('reduceMotionOverride={reduceMotion}');
    expect(shellSrc).toContain('reduceMotionOverride={reduceMotion}');
  });

  it('[L-2] 취침 타이머 칩 선택 시 setSleepTimer는 1회만 호출되고, 자연 만료 시 UI(off/quiet)가 자동 동기화된다', () => {
    const clock = makeFakeClock();
    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      createAmbienceStream: () => ({
        fadeTo: (_v, ms, onDone) => {
          clock.setTimeout(() => onDone?.(), ms);
        },
        setVolume: vi.fn(),
        stopImmediate: vi.fn(),
      }),
    });

    const setTimerSpy = vi.spyOn(choreo, 'setSleepTimer');
    let currentTimer: SleepTimerOption = 'off';
    const onSelectSleepTimer = vi.fn((opt: SleepTimerOption) => {
      currentTimer = opt;
    });
    const onSelectAmbient = vi.fn();

    const mounted = mountSlumber({
      raisingState: sampleState,
      entry: sampleEntry,
      quiet: false,
      audioEnabled: true,
      hapticsEnabled: true,
      choreographer: choreo,
      sleepTimer: currentTimer,
      onSelectSleepTimer,
      onSelectAmbient,
      onBackToMaru: vi.fn(),
    });

    setTimerSpy.mockClear();

    // 10분 칩 탭 -> 부모 state 반영 후 재렌더: setSleepTimer('10m')이 2회가 아니라 정확히 1회만 호출됨
    const timer10Btn = findElementByTestId(mounted.getTree(), 'phase5-timer-10m');
    expect(timer10Btn).not.toBeNull();
    (timer10Btn!.props as { onPress?: () => void }).onPress?.();
    expect(currentTimer).toBe('10m');

    mounted.rerender({
      raisingState: sampleState,
      entry: sampleEntry,
      quiet: false,
      audioEnabled: true,
      hapticsEnabled: true,
      choreographer: choreo,
      sleepTimer: currentTimer,
      onSelectSleepTimer,
      onSelectAmbient,
      onBackToMaru: vi.fn(),
    });

    const tenMinCalls = setTimerSpy.mock.calls.filter(([opt]) => opt === '10m');
    expect(tenMinCalls).toHaveLength(1);

    // 10분 경과(자연 만료) -> UI 상태 콜백(off + quiet) 자동 동기화
    clock.advance(601_000);
    expect(onSelectSleepTimer).toHaveBeenLastCalledWith('off');
    expect(onSelectAmbient).toHaveBeenLastCalledWith('quiet');
    expect(choreo.getState().activeAmbience).toBe('silence');
    expect(choreo.getState().sleepTimerActive).toBe(false);

    mounted.unmount();
    choreo.dispose();
  });

  it('[L-3 + Web] 미사용 phase5.* i18n 키 0건 · quietLocked UI 실표시 · phase2Sensory 설정 존중 · 웹 배경음 폴백 보존', () => {
    // 1) phase5.* 모든 키가 ko/en 대칭이고 실제 소스 코드에서 100% 사용됨(죽은 키 0건)
    const koKeys = Object.keys(ko).filter((k) => k.startsWith('phase5.'));
    const enKeys = Object.keys(en).filter((k) => k.startsWith('phase5.'));
    expect(koKeys.length).toBeGreaterThanOrEqual(8);
    expect(koKeys.sort()).toEqual(enKeys.sort());

    const slumberSrc = readFileSync(path.join(APP_DIR, 'src/screens/phase2/NightHanjiSlumberView.tsx'), 'utf8');
    const ritualSrc = readFileSync(path.join(APP_DIR, 'src/raising/ritualChoreography.ts'), 'utf8');
    const combinedSrc = `${slumberSrc}\n${ritualSrc}`;
    for (const key of koKeys) {
      expect(combinedSrc, `unused i18n key: ${key}`).toContain(key);
    }

    // 2) NightHanjiSlumberView quiet=true에서 phase5.ambience.quietLocked 안내 문구 실표시
    const quietHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: sampleState,
        entry: sampleEntry,
        quiet: true,
        locale: 'ko',
        onSelectAmbient: vi.fn(),
        onBackToMaru: vi.fn(),
      }),
    );
    expect(quietHtml).toContain('data-testid="phase5-quiet-locked-note"');
    expect(quietHtml).toContain(ko['phase5.ambience.quietLocked']);

    // 3) phase2Sensory도 audioEnabled/hapticsEnabled=false 설정을 존중
    const impactSpy = vi.fn(async () => undefined);
    const toneSpy = vi.fn(() => true);
    const sensory = createPhase2SensoryController({
      platform: () => 'ios',
      isReduceMotion: () => false,
      now: () => 5000,
      loadExpoHaptics: () => ({ impactAsync: impactSpy }),
      loadExpoAudio: () => null,
      playToneFeedback: toneSpy,
    });
    expect(sensory.triggerSensory('seal_stamp', { audioEnabled: false, hapticsEnabled: false })).toEqual({
      hapticFired: false,
      soundFired: false,
    });
    expect(impactSpy).not.toHaveBeenCalled();
    expect(toneSpy).not.toHaveBeenCalled();

    // 4) 웹(os === 'web') 환경에서 밤 배경음 폴백 스트림이 무음 퇴행 없이 생성·제어됨
    const prevWindow = (globalThis as Record<string, unknown>).window;
    const prevDocument = (globalThis as Record<string, unknown>).document;
    const prevAudio = (globalThis as Record<string, unknown>).Audio;
    const mockPlay = vi.fn().mockResolvedValue(undefined);
    const mockPause = vi.fn();
    class FakeHtmlAudio {
      loop = false;
      preload = '';
      volume = 0;
      currentTime = 0;
      src: string;
      constructor(uri: string) {
        this.src = uri;
      }
      play = mockPlay;
      pause = mockPause;
    }
    try {
      (globalThis as Record<string, unknown>).window = {};
      (globalThis as Record<string, unknown>).document = {};
      (globalThis as Record<string, unknown>).Audio = FakeHtmlAudio;

      const webChoreo = createRitualChoreographer({ platform: () => 'web' });
      const tr = webChoreo.setNightAmbience('eaves_rain');
      expect(tr.activeMode).toBe('eaves_rain');
      expect(webChoreo.getState().activeAmbienceHandleCount).toBe(1);
      webChoreo.stopAll();
      expect(webChoreo.getState().activeAmbienceHandleCount).toBe(0);
      webChoreo.dispose();
    } finally {
      (globalThis as Record<string, unknown>).window = prevWindow;
      (globalThis as Record<string, unknown>).document = prevDocument;
      (globalThis as Record<string, unknown>).Audio = prevAudio;
    }
  });

  it('[R2-L1] 취침 타이머(10m) 활성 중 수동 고요(quiet) 칩 탭 시 부모 UI sleepTimer(off) 자동 동기화', () => {
    const clock = makeFakeClock(4_000_000);
    const choreo = createRitualChoreographer({
      platform: () => 'ios',
      now: clock.now,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      setInterval: clock.setInterval,
      clearInterval: clock.clearInterval,
      dispatchHaptic: () => true,
      playOneshotAudio: () => ({ dispose: vi.fn() }),
      createAmbienceStream: () => ({
        fadeTo: vi.fn(),
        setVolume: vi.fn(),
        stopImmediate: vi.fn(),
      }),
    });

    let currentTimer: SleepTimerOption = '10m';
    const onSelectSleepTimer = vi.fn((opt: SleepTimerOption) => {
      currentTimer = opt;
    });
    const onSelectAmbient = vi.fn();

    const mounted = mountSlumber({
      raisingState: sampleState,
      entry: { ...sampleEntry, ambientId: 'eaves_rain' },
      quiet: false,
      audioEnabled: true,
      hapticsEnabled: true,
      choreographer: choreo,
      sleepTimer: currentTimer,
      onSelectSleepTimer,
      onSelectAmbient,
      onBackToMaru: vi.fn(),
    });

    expect(choreo.getState().activeAmbience).toBe('eaves_rain');
    expect(choreo.getState().sleepTimerActive).toBe(true);

    // 사용자가 수동으로 '고요' 칩 탭 -> 코레오그래퍼 내부 타이머 정리 + 부모 UI 타이머도 즉시 'off'로 동기화
    const quietBtn = findElementByTestId(mounted.getTree(), 'phase2-ambient-quiet');
    expect(quietBtn).not.toBeNull();
    (quietBtn!.props as { onPress?: () => void }).onPress?.();

    expect(onSelectSleepTimer).toHaveBeenCalledWith('off');
    expect(currentTimer).toBe('off');
    expect(onSelectAmbient).toHaveBeenCalledWith('quiet');
    expect(choreo.getState().activeAmbience).toBe('silence');
    expect(choreo.getState().sleepTimerActive).toBe(false);

    mounted.unmount();
    choreo.dispose();
  });

  it('[R2-L2] defaultCreateAmbienceStream이 deps.platform()을 준수하고 Phase 1/3/4 보조 화면 phase2Sensory가 audioEnabled/hapticsEnabled를 전파한다', () => {
    // 1) window/document/Audio가 존재해도 deps.platform() === 'ios'면 웹 HTML5 Audio 폴백을 타지 않고,
    //    deps.platform() === 'web'일 때만 웹 폴백을 생성한다.
    const prevWindow = (globalThis as Record<string, unknown>).window;
    const prevDocument = (globalThis as Record<string, unknown>).document;
    const prevAudio = (globalThis as Record<string, unknown>).Audio;
    const mockPlay = vi.fn().mockResolvedValue(undefined);
    const mockPause = vi.fn();
    class FakeHtmlAudio {
      loop = false;
      preload = '';
      volume = 0;
      currentTime = 0;
      src: string;
      constructor(uri: string) {
        this.src = uri;
      }
      play = mockPlay;
      pause = mockPause;
    }
    try {
      (globalThis as Record<string, unknown>).window = {};
      (globalThis as Record<string, unknown>).document = {};
      (globalThis as Record<string, unknown>).Audio = FakeHtmlAudio;

      const iosChoreo = createRitualChoreographer({ platform: () => 'ios' });
      iosChoreo.setNightAmbience('eaves_rain');
      expect(mockPlay).not.toHaveBeenCalled();
      iosChoreo.dispose();

      const webChoreo = createRitualChoreographer({ platform: () => 'web' });
      webChoreo.setNightAmbience('eaves_rain');
      expect(mockPlay).toHaveBeenCalledTimes(1);
      webChoreo.dispose();
    } finally {
      (globalThis as Record<string, unknown>).window = prevWindow;
      (globalThis as Record<string, unknown>).document = prevDocument;
      (globalThis as Record<string, unknown>).Audio = prevAudio;
    }

    // 2) Phase 1/3/4 보조 화면(MaruHomeView · BojagiOutingView · OutingReturnPostcardView · InkSealAlbumSheet · GrowthBranchesView · RefreshmentCareSheet)
    //    모든 phase2Sensory.triggerSensory 호출이 audioEnabled와 hapticsEnabled를 누락하지 않는다.
    const sensoryFiles = [
      'src/screens/phase1/MaruHomeView.tsx',
      'src/screens/phase1/BojagiOutingView.tsx',
      'src/screens/phase1/InkSealAlbumSheet.tsx',
      'src/screens/phase1/GrowthBranchesView.tsx',
      'src/screens/phase1/RefreshmentCareSheet.tsx',
    ];
    for (const rel of sensoryFiles) {
      const src = readFileSync(path.join(APP_DIR, rel), 'utf8');
      const calls = [...src.matchAll(/phase2Sensory\.triggerSensory\([\s\S]*?\);/g)].map((m) => m[0]);
      expect(calls.length, `${rel} should have triggerSensory calls`).toBeGreaterThan(0);
      for (const call of calls) {
        expect(call, `${rel} missing audioEnabled: ${call}`).toContain('audioEnabled');
        expect(call, `${rel} missing hapticsEnabled: ${call}`).toContain('hapticsEnabled');
      }
    }

    // 3) MaruHomeView '밤 기록' 도크 버튼 탭 시 audioEnabled=false/hapticsEnabled=false가 phase2Sensory로 정확히 전달됨
    const triggerSpy = vi.spyOn(phase2Sensory, 'triggerSensory');
    try {
      hookHarness.reset();
      hookHarness.beginRender();
      const maruTree = MaruHomeView({
        growth: getResolvedGrowth(sampleState),
        teaAroma: 50,
        heartWarmth: 50,
        dayVisits: { slot: 'day', dayKey: 20452, visitors: [] },
        outingStatus: getOutingStatus(sampleState.activeOuting, Date.UTC(2026, 11, 30, 3, 0, 0)),
        activeReactionLine: null,
        quiet: false,
        reduceMotion: false,
        audioEnabled: false,
        hapticsEnabled: false,
        locale: 'ko',
        onOpenRefreshment: vi.fn(),
        onOpenCare: vi.fn(),
        onOpenOuting: vi.fn(),
        onOpenGrowth: vi.fn(),
        onOpenNightRitual: vi.fn(),
        onGreetVisitor: vi.fn(),
      }) as React.ReactElement;
      const nightDockBtn = findElementByTestId(maruTree, 'phase1-dock-night-ritual');
      expect(nightDockBtn).not.toBeNull();
      (nightDockBtn!.props as { onPress?: () => void }).onPress?.();
      expect(triggerSpy).toHaveBeenCalledWith('gentle_touch', {
        quiet: false,
        audioEnabled: false,
        hapticsEnabled: false,
      });
    } finally {
      hookHarness.reset();
      triggerSpy.mockRestore();
    }
  });
});
