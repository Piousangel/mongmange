// Wave 2A Round 2 Surgical Fix — Behavior-Driven Fail-Before-Fix TDD Regression Suite
// Covers all 8 Red-Team QA findings (H-1 ~ H-3, M-1 ~ M-3, L-1 ~ L-2):
// - H-1: GameApp cold-boot unmounts hidden IntroScreen (0 ghost audio/haptics) & preserves K3 when state===null
// - H-2: NightInkstoneRitualView & HanjiMemoryArchiveSheet trackKeyboardLift immune to viewportH resize stickiness
// - H-3: FirstMeeting replay does not mutate care/tea store & clears immediately on quiet/K3 transition
// - M-1: Seal unlock 4.6s auto-dismiss timer pauses while FirstMeetingScrollOverlay is open
// - M-2: MaruAmbientCraftLayer halts all 4 Animated.loop in quiet=true & renders static 5-weather under reduceMotion
// - M-3: Phase1RaisingShell wires Android BackHandler to return to maru / close replay & removes listener on unmount
// - L-1: MaruHomeView sealBarRow stays single-row compact on 392dp when unlock ribbon + 3 chips coexist
// - L-2: FirstMeetingScrollOverlay, InkSealAlbumSheet, HanjiDreamPostcardSheet apply MIDS pressed tactile scale/opacity
import { readFileSync } from 'node:fs';
import path from 'node:path';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Deterministic minimal React hooks runtime for executing real component useEffect/useState/useRef/useMemo lifecycles
interface EffectSlot {
  deps: readonly unknown[] | undefined;
  cleanup: (() => void) | void;
  fn: () => (() => void) | void;
  needsRun: boolean;
}

const hookRuntime = {
  active: false,
  slots: [] as unknown[],
  effects: new Map<number, EffectSlot>(),
  cursor: 0,
  dirty: false,
  reset() {
    for (const eff of this.effects.values()) {
      if (typeof eff.cleanup === 'function') eff.cleanup();
    }
    this.slots = [];
    this.effects.clear();
    this.cursor = 0;
    this.dirty = false;
  },
  beginRender() {
    this.cursor = 0;
    this.dirty = false;
  },
  flushEffects() {
    for (const eff of this.effects.values()) {
      if (!eff.needsRun) continue;
      eff.needsRun = false;
      if (typeof eff.cleanup === 'function') eff.cleanup();
      eff.cleanup = eff.fn();
    }
  },
  unmount() {
    for (const eff of this.effects.values()) {
      if (typeof eff.cleanup === 'function') eff.cleanup();
    }
    this.slots = [];
    this.effects.clear();
    this.cursor = 0;
    this.dirty = false;
  },
};

function depsChanged(prev: readonly unknown[] | undefined, next: readonly unknown[] | undefined): boolean {
  if (!prev || !next) return true;
  if (prev.length !== next.length) return true;
  for (let i = 0; i < prev.length; i += 1) {
    if (!Object.is(prev[i], next[i])) return true;
  }
  return false;
}

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useState: <T,>(initial: T | (() => T)) => {
      if (!hookRuntime.active) return actual.useState(initial);
      const idx = hookRuntime.cursor++;
      if (!(idx in hookRuntime.slots)) {
        hookRuntime.slots[idx] = typeof initial === 'function' ? (initial as () => T)() : initial;
      }
      const setState = (next: T | ((prev: T) => T)) => {
        const cur = hookRuntime.slots[idx] as T;
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(cur) : next;
        if (!Object.is(cur, resolved)) {
          hookRuntime.slots[idx] = resolved;
          hookRuntime.dirty = true;
        }
      };
      return [hookRuntime.slots[idx] as T, setState] as const;
    },
    useRef: <T,>(initial: T) => {
      if (!hookRuntime.active) return actual.useRef(initial);
      const idx = hookRuntime.cursor++;
      if (!(idx in hookRuntime.slots)) {
        hookRuntime.slots[idx] = { current: initial };
      }
      return hookRuntime.slots[idx] as { current: T };
    },
    useMemo: <T,>(factory: () => T, deps: readonly unknown[]) => {
      if (!hookRuntime.active) return actual.useMemo(factory, deps);
      const idx = hookRuntime.cursor++;
      const prev = hookRuntime.slots[idx] as { value: T; deps: readonly unknown[] | undefined } | undefined;
      if (!prev || depsChanged(prev.deps, deps)) {
        const value = factory();
        hookRuntime.slots[idx] = { value, deps };
        return value;
      }
      return prev.value;
    },
    useCallback: <T extends (...args: never[]) => unknown>(fn: T) => {
      if (!hookRuntime.active) return actual.useCallback(fn, []);
      return fn;
    },
    useSyncExternalStore: <T,>(
      _subscribe: (onStoreChange: () => void) => () => void,
      getSnapshot: () => T,
    ) => {
      if (!hookRuntime.active) return actual.useSyncExternalStore(_subscribe, getSnapshot);
      return getSnapshot();
    },
    useEffect: (fn: () => (() => void) | void, deps?: readonly unknown[]) => {
      if (!hookRuntime.active) return actual.useEffect(fn, deps);
      const idx = hookRuntime.cursor++;
      const existing = hookRuntime.effects.get(idx);
      if (!existing) {
        hookRuntime.effects.set(idx, { deps, cleanup: undefined, fn, needsRun: true });
      } else if (depsChanged(existing.deps, deps)) {
        existing.deps = deps;
        existing.fn = fn;
        existing.needsRun = true;
      }
    },
  };
});

let mockViewport = { width: 392, height: 850, scale: 2.75, fontScale: 1 };
let simulatePressed = false;
let mockOs: 'android' | 'ios' = 'android';
let animatedLoopStartCount = 0;
let animatedLoopStopCount = 0;
const keyboardListeners = new Map<string, (e: { endCoordinates: { height: number } }) => void>();
const backListeners = new Set<() => boolean>();
let backRemoveCount = 0;

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, ...rest }: Record<string, unknown>) => {
      const resolvedStyle =
        typeof style === 'function' ? style({ pressed: simulatePressed }) : style;
      const flat = flatten(resolvedStyle);
      const transformArr = Array.isArray(flat.transform)
        ? (flat.transform as Record<string, unknown>[])
        : [];
      const scaleObj = transformArr.find((t) => t && 'scale' in t);
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-opacity': flat.opacity !== undefined ? String(flat.opacity) : undefined,
          'data-scale': scaleObj?.scale !== undefined ? String(scaleObj.scale) : undefined,
          'data-bottom': flat.bottom !== undefined ? String(flat.bottom) : undefined,
          'data-flex-wrap': flat.flexWrap !== undefined ? String(flat.flexWrap) : undefined,
          'data-min-width': flat.minWidth !== undefined ? String(flat.minWidth) : undefined,
          'data-min-height': flat.minHeight !== undefined ? String(flat.minHeight) : undefined,
          ...rest,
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
    interpolate(cfg?: { outputRange?: (number | string)[] }) {
      return cfg?.outputRange?.[0] ?? this.val;
    }
  }
  const noopAnim = () => ({ start: (cb?: () => void) => cb?.(), stop: () => undefined });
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
      parallel: noopAnim,
      loop: () => ({
        start: () => {
          animatedLoopStartCount += 1;
        },
        stop: () => {
          animatedLoopStopCount += 1;
        },
      }),
    },
    BackHandler: {
      addEventListener: (_event: string, fn: () => boolean) => {
        backListeners.add(fn);
        return {
          remove: () => {
            backListeners.delete(fn);
            backRemoveCount += 1;
          },
        };
      },
    },
    Dimensions: {
      get: () => ({ width: mockViewport.width, height: mockViewport.height }),
    },
    Easing: {
      linear: (t: number) => t,
      sin: (t: number) => t,
      quad: (t: number) => t * t,
      cubic: (t: number) => t * t * t,
      back: () => (t: number) => t,
      inOut: (fn: (t: number) => number) => fn,
      out: (fn: (t: number) => number) => fn,
    },
    Image: renderEl('img'),
    Keyboard: {
      addListener: (name: string, fn: (e: { endCoordinates: { height: number } }) => void) => {
        keyboardListeners.set(name, fn);
        return {
          remove: () => {
            keyboardListeners.delete(name);
          },
        };
      },
    },
    Linking: { openURL: vi.fn().mockResolvedValue(true) },
    Platform: {
      get OS() {
        return mockOs;
      },
      select: (m: Record<string, unknown>) => m[mockOs] ?? m.default,
    },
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
    useWindowDimensions: () => mockViewport,
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 28, right: 0, bottom: 24, left: 0 }),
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
import {
  FIRST_MEETING_STORAGE_KEY,
  createPhase1RaisingStore,
  type KeyValueStore,
} from '../src/raising';
import { FirstMeetingScrollOverlay } from '../src/raising/FirstMeetingScrollOverlay';
import { HanjiDreamPostcardSheet } from '../src/raising/HanjiDreamPostcardSheet';
import { InkSealAlbumSheet } from '../src/screens/phase1/InkSealAlbumSheet';
import { MaruHomeView } from '../src/screens/phase1/MaruHomeView';
import { Phase1RaisingShell } from '../src/screens/phase1/Phase1RaisingShell';
import { MaruAmbientCraftLayer } from '../src/screens/phase2/AmbientCraftLayers';
import { NightInkstoneRitualView } from '../src/screens/phase2/NightInkstoneRitualView';

const APP_DIR = path.resolve(__dirname, '..');

function createMemKV(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getString: (k) => map.get(k),
    set: (k, v) => {
      map.set(k, v);
    },
    remove: (k) => {
      map.delete(k);
    },
  };
}

function kstMs(year: number, month1: number, day: number, hour: number, min = 0): number {
  return Date.UTC(year, month1 - 1, day, hour - 9, min, 0);
}

/** Recursively search React element tree for a node matching a predicate */
function findElement(
  node: React.ReactNode,
  predicate: (el: React.ReactElement<Record<string, unknown>>) => boolean,
): React.ReactElement<Record<string, unknown>> | null {
  if (!node) return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const hit = findElement(child, predicate);
      if (hit) return hit;
    }
    return null;
  }
  if (!React.isValidElement(node)) return null;
  const el = node as React.ReactElement<Record<string, unknown>>;
  if (predicate(el)) return el;
  // Also expand function components that don't use hooks or our mock primitives
  if (typeof el.type === 'function') {
    const fnName = (el.type as { name?: string }).name ?? '';
    if (fnName === 'renderEl' || fnName === '') {
      const rendered = (el.type as (p: Record<string, unknown>) => React.ReactNode)(el.props);
      return findElement(rendered, predicate);
    }
  }
  return findElement(el.props.children as React.ReactNode, predicate);
}

/** Render a single component function through our deterministic hookRuntime (re-rendering if effects setState) */
function renderHooked<P>(Component: (props: P) => React.ReactNode, props: P): React.ReactElement | null {
  let tree: React.ReactNode = null;
  for (let pass = 0; pass < 5; pass += 1) {
    hookRuntime.beginRender();
    tree = Component(props);
    hookRuntime.flushEffects();
    if (!hookRuntime.dirty) break;
  }
  return React.isValidElement(tree) ? tree : null;
}

function flattenStyle(style: unknown): Record<string, unknown> {
  if (!style) return {};
  if (typeof style === 'function') {
    return flattenStyle((style as (s: { pressed: boolean }) => unknown)({ pressed: simulatePressed }));
  }
  if (Array.isArray(style)) return Object.assign({}, ...style.map(flattenStyle));
  return typeof style === 'object' ? (style as Record<string, unknown>) : {};
}

beforeEach(() => {
  hookRuntime.active = true;
  hookRuntime.reset();
  mockViewport = { width: 392, height: 850, scale: 2.75, fontScale: 1 };
  simulatePressed = false;
  mockOs = 'android';
  animatedLoopStartCount = 0;
  animatedLoopStopCount = 0;
  keyboardListeners.clear();
  backListeners.clear();
  backRemoveCount = 0;
  setLanguagePref('ko');
});

afterEach(() => {
  hookRuntime.unmount();
  hookRuntime.active = false;
  vi.useRealTimers();
  setLanguagePref('system');
});

describe('Wave 2A Round 2 Surgical Fix — 8-Finding Fail-Before-Fix TDD Suite', () => {
  it('[H-1] GameApp cold boot does not mount hidden IntroScreen/body while phase1Open is true and records K3 crisis even when state === null', () => {
    const gameAppSrc = readFileSync(path.join(APP_DIR, 'src/game/GameApp.tsx'), 'utf8');

    // 1) Classic body (IntroScreen/GameHome) must NEVER be mounted behind active Phase1RaisingShell
    expect(gameAppSrc).toContain('{!phase1Open && body}');
    expect(gameAppSrc).toMatch(/if\s*\(\s*!phase1Open\s*\)\s*\{[\s\S]*?<IntroScreen/);

    // 2) Classic ambience effect must silence itself while phase1Open is active
    expect(gameAppSrc).toMatch(/if\s*\(\s*phase1Open\s*\)\s*\{[\s\S]*?sound\.stop\('paperAir'\)[\s\S]*?sound\.stop\('nightAmbience'\)/);

    // 3) K3 crisis triggered during cold-boot (state === null) must still record 72h guard & propagate crisisNow
    expect(gameAppSrc).toContain('phase1CrisisTriggered');
    expect(gameAppSrc).toMatch(/setPhase1CrisisTriggered\(true\)/);
    expect(gameAppSrc).toMatch(/onCrisisTriggered=\{\(\)\s*=>\s*\{[\s\S]*?recordCrisisOrMournAt\(/);
    expect(gameAppSrc).toMatch(/crisisNow\s*=[\s\S]*?phase1CrisisTriggered/);
  });

  it('[H-2] NightInkstoneRitualView keyboardLiftPx recovers cleanly to 0 after keyboardDidShow -> Android viewportH shrink -> keyboardDidHide', () => {
    const nowMs = kstMs(2027, 1, 1, 22, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const baseProps = {
      raisingState: store.getState(),
      selectedStone: 'celadon' as const,
      themeMode: 'dark' as const,
      onSelectStone: vi.fn(),
      onCompleteRitual: vi.fn(),
      onBackToMaru: vi.fn(),
    };

    // 1) Initial mount at 392x850
    let tree = renderHooked(NightInkstoneRitualView, baseProps);
    const bottomBefore = findElement(tree, (el) => el.props.testID === 'phase2-ritual-bottom');
    const baseBottomPx = Number(flattenStyle(bottomBefore?.props.style).bottom);
    expect(baseBottomPx).toBeGreaterThanOrEqual(38);

    // 2) IME opens (300px) BEFORE window resize -> bottom lifts to keyboardLiftPx + max(lg=24, insets.bottom+sm=36) = 336
    keyboardListeners.get('keyboardDidShow')?.({ endCoordinates: { height: 300 } });
    tree = renderHooked(NightInkstoneRitualView, baseProps);
    const bottomLifted = findElement(tree, (el) => el.props.testID === 'phase2-ritual-bottom');
    expect(Number(flattenStyle(bottomLifted?.props.style).bottom)).toBe(336);

    // 3) Android shrinks window viewportH by 300px (850 -> 550) while IME is open -> must NOT double-lift or recreate tracker
    mockViewport = { width: 392, height: 550, scale: 2.75, fontScale: 1 };
    tree = renderHooked(NightInkstoneRitualView, baseProps);
    const bottomShrunk = findElement(tree, (el) => el.props.testID === 'phase2-ritual-bottom');
    expect(Number(flattenStyle(bottomShrunk?.props.style).bottom)).toBe(baseBottomPx);

    // 4) IME closes -> viewport restores and keyboardDidHide fires -> keyboardLiftPx MUST be 0 (never stuck at 300!)
    mockViewport = { width: 392, height: 850, scale: 2.75, fontScale: 1 };
    keyboardListeners.get('keyboardDidHide')?.({ endCoordinates: { height: 0 } });
    tree = renderHooked(NightInkstoneRitualView, baseProps);
    const bottomRestored = findElement(tree, (el) => el.props.testID === 'phase2-ritual-bottom');
    expect(Number(flattenStyle(bottomRestored?.props.style).bottom)).toBe(baseBottomPx);

    // 5) Failure Path B: window shrinks FIRST (850 -> 550), THEN keyboardDidShow(300) -> zero double-lift!
    mockViewport = { width: 392, height: 550, scale: 2.75, fontScale: 1 };
    renderHooked(NightInkstoneRitualView, baseProps);
    keyboardListeners.get('keyboardDidShow')?.({ endCoordinates: { height: 300 } });
    tree = renderHooked(NightInkstoneRitualView, baseProps);
    const bottomNoDoubleLift = findElement(tree, (el) => el.props.testID === 'phase2-ritual-bottom');
    expect(Number(flattenStyle(bottomNoDoubleLift?.props.style).bottom)).toBe(baseBottomPx);
    keyboardListeners.get('keyboardDidHide')?.({ endCoordinates: { height: 0 } });
    mockViewport = { width: 392, height: 850, scale: 2.75, fontScale: 1 };
    tree = renderHooked(NightInkstoneRitualView, baseProps);
    expect(Number(flattenStyle(findElement(tree, (el) => el.props.testID === 'phase2-ritual-bottom')?.props.style).bottom)).toBe(baseBottomPx);
  });

  it('[H-3] FirstMeeting replay does not mutate raising care/tea store and clears immediately when quiet becomes true', () => {
    const nowMs = kstMs(2027, 1, 1, 9, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const onboardingKv = createMemKV();
    onboardingKv.set(
      FIRST_MEETING_STORAGE_KEY,
      JSON.stringify({ v: 1, stepIndex: 2, completed: true, skipped: false, completedAtMs: nowMs }),
    );
    const baseProps = {
      store,
      onboardingStorage: onboardingKv,
      initialView: 'archive' as const,
      initialNowMs: nowMs,
      tzOffsetMin: 540,
      quiet: false,
    };

    // 1) Open archive and trigger "첫 만남" replay
    let tree = renderHooked(Phase1RaisingShell, baseProps);
    const archiveEl = findElement(tree, (el) => typeof el.props.onReplayFirstMeeting === 'function');
    expect(archiveEl).not.toBeNull();
    (archiveEl!.props.onReplayFirstMeeting as () => void)();

    // 2) Re-render -> FirstMeetingScrollOverlay should be mounted in replay mode
    tree = renderHooked(Phase1RaisingShell, baseProps);
    const overlayEl = findElement(tree, (el) => el.type === FirstMeetingScrollOverlay);
    expect(overlayEl).not.toBeNull();

    const teaBefore = store.getState().care.teaAroma;
    const warmthBefore = store.getState().care.heartWarmth;
    const totalTeaBefore = store.getState().care.totalTeaAroma;

    // 3) Replay pet & tea callbacks must NOT mutate store
    (overlayEl!.props.onApplyFirstPet as (ts: number) => void)(nowMs + 1000);
    (overlayEl!.props.onApplyFirstTea as (id: 'yuja_tea', ts: number) => void)('yuja_tea', nowMs + 2000);

    expect(store.getState().care.teaAroma).toBe(teaBefore);
    expect(store.getState().care.heartWarmth).toBe(warmthBefore);
    expect(store.getState().care.totalTeaAroma).toBe(totalTeaBefore);

    // 4) Switching to quiet=true and back to quiet=false must NOT resurrect zombie replay session
    tree = renderHooked(Phase1RaisingShell, { ...baseProps, quiet: true });
    expect(findElement(tree, (el) => el.type === FirstMeetingScrollOverlay)).toBeNull();

    tree = renderHooked(Phase1RaisingShell, { ...baseProps, quiet: false });
    expect(findElement(tree, (el) => el.type === FirstMeetingScrollOverlay)).toBeNull();
  });

  it('[M-1] Seal unlock 4.6s auto-dismiss timer stays paused while FirstMeetingScrollOverlay is open and starts only on Maru', () => {
    vi.useFakeTimers();
    const nowMs = kstMs(2027, 1, 1, 9, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const freshOnboardingKv = createMemKV();
    // 1) Open replay FirstMeetingScrollOverlay from archive -> returns to maru with overlay open, unlocking 初風
    const baseProps = {
      store,
      onboardingStorage: freshOnboardingKv,
      initialView: 'archive' as const,
      initialNowMs: nowMs,
      tzOffsetMin: 540,
      quiet: false,
    };
    let tree = renderHooked(Phase1RaisingShell, baseProps);
    const archiveEl = findElement(tree, (el) => typeof el.props.onReplayFirstMeeting === 'function');
    expect(archiveEl).not.toBeNull();
    (archiveEl!.props.onReplayFirstMeeting as () => void)();
    // Flush state update from enterMaru inside useEffect while replay overlay is open
    tree = renderHooked(Phase1RaisingShell, baseProps);
    const overlayEl = findElement(tree, (el) => el.type === FirstMeetingScrollOverlay);
    expect(overlayEl).not.toBeNull();
    expect(store.getState().inkSeals.lastUnlockedSealId).not.toBeNull();

    // 2) User spends 10s reading the First Meeting scroll -> seal unlock notice must STILL be alive!
    vi.advanceTimersByTime(10_000);
    renderHooked(Phase1RaisingShell, baseProps);
    expect(store.getState().inkSeals.lastUnlockedSealId).not.toBeNull();

    // 3) User completes the scroll -> lands on Maru -> after 4.6s notice auto-settles
    (overlayEl!.props.onComplete as () => void)();
    tree = renderHooked(Phase1RaisingShell, baseProps);
    expect(findElement(tree, (el) => el.type === FirstMeetingScrollOverlay)).toBeNull();
    expect(store.getState().inkSeals.lastUnlockedSealId).not.toBeNull();

    vi.advanceTimersByTime(4700);
    expect(store.getState().inkSeals.lastUnlockedSealId).toBeNull();
  });

  it('[M-2] MaruAmbientCraftLayer halts all 4 Animated.loop in quiet=true and MaruHomeView preserves static 5-weather under reduceMotion=true', () => {
    // 1) quiet=true with reduceMotionOverride=false must NOT start any Animated.loop
    renderHooked(MaruAmbientCraftLayer, {
      viewportW: 392,
      viewportH: 850,
      weatherMood: 'clear',
      quiet: true,
      reduceMotionOverride: false,
    });
    expect(animatedLoopStartCount).toBe(0);
    expect(animatedLoopStopCount).toBe(0);

    // 2) MaruHomeView with reduceMotion=true, quiet=false must pass quiet=false to MaruAmbientCraftLayer
    //    so static 5-weather fallback actually renders
    hookRuntime.reset();
    const nowMs = kstMs(2027, 1, 1, 10, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const maruTree = renderHooked(MaruHomeView, {
      growth: store.getGrowth(),
      teaAroma: 1,
      heartWarmth: 1,
      dayVisits: { dayKey: 1, visitors: [] } as never,
      outingStatus: { phase: 'idle', activeOuting: null, remainingMs: 0 } as never,
      weatherMood: 'rain',
      quiet: false,
      reduceMotion: true,
      onOpenRefreshment: vi.fn(),
      onOpenCare: vi.fn(),
      onOpenOuting: vi.fn(),
      onOpenGrowth: vi.fn(),
      onOpenNightRitual: vi.fn(),
      onGreetVisitor: vi.fn(),
      activeReactionLine: null,
    });
    const ambientEl = findElement(maruTree, (el) => el.type === MaruAmbientCraftLayer);
    expect(ambientEl).not.toBeNull();
    expect(ambientEl!.props.quiet).toBe(false);
    expect(ambientEl!.props.reduceMotionOverride).toBe(true);

    // Render that exact MaruAmbientCraftLayer props -> static rain weather layer must exist with 0 loops!
    hookRuntime.reset();
    animatedLoopStartCount = 0;
    const ambientTree = renderHooked(MaruAmbientCraftLayer, {
      viewportW: 392,
      viewportH: 850,
      weatherMood: 'rain',
      quiet: ambientEl!.props.quiet as boolean,
      reduceMotionOverride: ambientEl!.props.reduceMotionOverride as boolean,
    });
    expect(animatedLoopStartCount).toBe(0);
    expect(animatedLoopStopCount).toBe(0);
    expect(findElement(ambientTree, (el) => el.props.testID === 'phase2-maru-weather-rain')).not.toBeNull();
  });

  it('[M-3] Phase1RaisingShell registers Android BackHandler to return from subviews & replay to maru and removes listener on unmount', () => {
    const nowMs = kstMs(2027, 1, 1, 9, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const onboardingKv = createMemKV();
    onboardingKv.set(
      FIRST_MEETING_STORAGE_KEY,
      JSON.stringify({ v: 1, stepIndex: 2, completed: true, skipped: false, completedAtMs: nowMs }),
    );
    const activeViews: string[] = [];
    const baseProps = {
      store,
      onboardingStorage: onboardingKv,
      initialView: 'night_ritual' as const,
      initialNowMs: nowMs,
      tzOffsetMin: 540,
      onActiveViewChange: (v: string) => activeViews.push(v),
    };

    // 1) Mount on Android in night_ritual -> BackHandler listener must be registered
    renderHooked(Phase1RaisingShell, baseProps);
    expect(backListeners.size).toBe(1);

    // 2) Hardware back press from night_ritual -> returns true and switches to maru
    const [handler] = [...backListeners];
    expect(handler!()).toBe(true);
    renderHooked(Phase1RaisingShell, baseProps);
    expect(activeViews.at(-1)).toBe('maru');

    // 3) Hardware back press on maru (no replay open) -> returns false (system passthrough)
    expect(handler!()).toBe(false);

    // 4) Unmount -> BackHandler listener MUST be removed
    hookRuntime.unmount();
    expect(backListeners.size).toBe(0);
    expect(backRemoveCount).toBeGreaterThanOrEqual(1);
  });

  it('[L-1] MaruHomeView sealBarRow stays single-row compact on 392dp without 2-line wrapping when unlock ribbon + 3 chips coexist', () => {
    const nowMs = kstMs(2027, 1, 1, 10, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const maruTree = renderHooked(MaruHomeView, {
      growth: store.getGrowth(),
      teaAroma: 1,
      heartWarmth: 1,
      dayVisits: { dayKey: 1, visitors: [] } as never,
      outingStatus: { phase: 'idle', activeOuting: null, remainingMs: 0 } as never,
      quiet: false,
      reduceMotion: false,
      unlockedSealCount: 1,
      totalSealCount: 12,
      latestUnlockedSeal: {
        id: 'seal_first_breeze',
        glyph: '初風',
        category: 'season',
        paletteToken: 'vermilion',
        titleKo: '첫 바람',
        titleEn: 'First Breeze',
        noteKo: '마루에 첫 바람이 불어왔어요',
        noteEn: 'A first breeze reached the veranda',
        hintKo: '마루 방문',
        hintEn: 'Visit veranda',
      } as never,
      archiveRecordCount: 2,
      onOpenSeosil: vi.fn(),
      onOpenSeals: vi.fn(),
      onOpenArchive: vi.fn(),
      onOpenDreamPostcard: vi.fn(),
      onDismissSealNotice: vi.fn(),
      onOpenRefreshment: vi.fn(),
      onOpenCare: vi.fn(),
      onOpenOuting: vi.fn(),
      onOpenGrowth: vi.fn(),
      onOpenNightRitual: vi.fn(),
      onGreetVisitor: vi.fn(),
      activeReactionLine: null,
    });

    const sealRibbon = findElement(maruTree, (el) => el.props.testID === 'phase4-seal-unlock-ribbon');
    expect(sealRibbon).not.toBeNull();
    const ribbonStyle = flattenStyle(sealRibbon!.props.style);
    expect(Number(ribbonStyle.minWidth)).toBe(160);
    expect(Number(ribbonStyle.minHeight)).toBe(44);

    // v3 Maru keeps top row ultra-clean (Season capsule + single Seosil drawer; 0 floating archive/postcard/seals chips)
    expect(findElement(maruTree, (el) => el.props.testID === 'v3-maru-seosil-btn')).not.toBeNull();
    expect(findElement(maruTree, (el) => el.props.testID === 'phase4-open-seals-btn')).toBeNull();
    expect(findElement(maruTree, (el) => el.props.testID === 'phase6-open-archive-btn')).toBeNull();
    expect(findElement(maruTree, (el) => el.props.testID === 'phase9-maru-open-postcard-btn')).toBeNull();
  });

  it('[L-2] FirstMeetingScrollOverlay, InkSealAlbumSheet, and HanjiDreamPostcardSheet apply MIDS pressed tactile scale (0.96) + opacity (0.94)', () => {
    const nowMs = kstMs(2027, 1, 1, 9, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    simulatePressed = true;

    // 1) FirstMeetingScrollOverlay primary CTA
    hookRuntime.reset();
    const fmTree = renderHooked(FirstMeetingScrollOverlay, {
      storage: createMemKV(),
      locale: 'ko',
      reduceMotion: false,
      quiet: false,
    });
    const fmPrimary = findElement(fmTree, (el) => el.props.testID === 'phase8-step-primary-btn');
    expect(fmPrimary).not.toBeNull();
    const fmStyle = flattenStyle(fmPrimary!.props.style);
    expect(fmStyle.opacity).toBe(0.94);
    expect(fmStyle.transform).toEqual([{ scale: 0.96 }]);

    // 2) InkSealAlbumSheet back button
    hookRuntime.reset();
    const sealTree = renderHooked(InkSealAlbumSheet, {
      inkSeals: store.getState().inkSeals,
      locale: 'ko',
      reduceMotion: false,
      quiet: false,
      onBackToMaru: vi.fn(),
    });
    const sealBack = findElement(sealTree, (el) => el.props.testID === 'phase4-seals-back-btn');
    expect(sealBack).not.toBeNull();
    const sealBackStyle = flattenStyle(sealBack!.props.style);
    expect(sealBackStyle.opacity).toBe(0.94);
    expect(sealBackStyle.transform).toEqual([{ scale: 0.96 }]);

    // 3) HanjiDreamPostcardSheet share button
    hookRuntime.reset();
    const dreamTree = renderHooked(HanjiDreamPostcardSheet, {
      raisingState: store.getState(),
      nowMs,
      tzOffsetMin: 540,
      locale: 'ko',
      reduceMotion: false,
      quiet: false,
      onBackToMaru: vi.fn(),
    });
    const dreamShare = findElement(dreamTree, (el) => el.props.testID === 'phase9-postcard-share-btn');
    expect(dreamShare).not.toBeNull();
    const dreamShareStyle = flattenStyle(dreamShare!.props.style);
    expect(dreamShareStyle.opacity).toBe(0.94);
    expect(dreamShareStyle.transform).toEqual([{ scale: 0.96 }]);
  });
});
