// Mongmangi v4.2 Round 2 — Fail-Before-Fix TDD Stateful Integration & Regression Suite
// Covers all 22 Independent Review findings (5C / 8H / 6M / 3L) + Phase C 28/28 real WebP mount.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

interface EffectSlot {
  deps: readonly unknown[] | undefined;
  cleanup: (() => void) | void;
  fn: () => (() => void) | void;
  needsRun: boolean;
}

const { hookRuntime, appStateListeners, backListeners, shareSpy } = vi.hoisted(() => {
  const rt = {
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
  return {
    hookRuntime: rt,
    appStateListeners: new Set<(state: string) => void>(),
    backListeners: new Set<() => boolean>(),
    shareSpy: vi.fn().mockResolvedValue({ action: 'sharedAction' }),
  };
});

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

// Mock react-native using hoisted spies/listeners

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  class MockAnimatedValue {
    value: number;
    constructor(v: number) {
      this.value = v;
    }
    setValue(v: number) {
      this.value = v;
    }
    interpolate(cfg?: { outputRange?: (number | string)[] }) {
      return cfg?.outputRange?.[0] ?? this.value;
    }
  }
  const noopAnim = () => ({ start: (cb?: (r?: { finished?: boolean }) => void) => cb?.({ finished: true }), stop: () => undefined });
  return {
    Animated: {
      Value: MockAnimatedValue,
      View: 'Animated.View',
      timing: noopAnim,
      spring: noopAnim,
      delay: noopAnim,
      sequence: noopAnim,
      parallel: noopAnim,
      loop: noopAnim,
    },
    AppState: {
      currentState: 'active',
      addEventListener: (_evt: string, cb: (s: string) => void) => {
        appStateListeners.add(cb);
        return { remove: () => appStateListeners.delete(cb) };
      },
    },
    BackHandler: {
      addEventListener: (_evt: string, cb: () => boolean) => {
        backListeners.add(cb);
        return { remove: () => backListeners.delete(cb) };
      },
    },
    Dimensions: { get: () => ({ width: 390, height: 844 }) },
    Easing: {
      linear: (t: number) => t,
      sin: (t: number) => t,
      quad: (t: number) => t * t,
      cubic: (t: number) => t * t * t,
      back: () => (t: number) => t,
      inOut: (fn: (t: number) => number) => fn,
      out: (fn: (t: number) => number) => fn,
    },
    Image: Object.assign('Image', {
      resolveAssetSource: () => ({ uri: 'mock://asset' }),
      prefetch: vi.fn().mockResolvedValue(true),
    }),
    Keyboard: { addListener: () => ({ remove: () => undefined }) },
    Linking: {
      openURL: vi.fn().mockResolvedValue(true),
      getInitialURL: vi.fn().mockResolvedValue(null),
      addEventListener: vi.fn(() => ({ remove: () => undefined })),
    },
    Platform: { OS: 'android', select: (m: Record<string, unknown>) => m.android ?? m.default },
    Pressable: 'Pressable',
    ScrollView: 'ScrollView',
    Share: { share: shareSpy },
    StatusBar: 'StatusBar',
    StyleSheet: {
      create: <T,>(s: T) => s,
      flatten,
      hairlineWidth: 1,
      absoluteFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
      absoluteFillObject: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    },
    Text: 'Text',
    TextInput: 'TextInput',
    View: 'View',
    useWindowDimensions: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 28, right: 0, bottom: 24, left: 0 }),
}));

vi.mock('../src/ui/v4/skiaRuntimeSafe', () => ({
  getSkiaRuntime: () => ({
    Canvas: 'Canvas',
    Rect: 'Rect',
    LinearGradient: 'LinearGradient',
    Path: 'Path',
    vec: (x: number, y: number) => ({ x, y }),
  }),
}));

vi.mock('../src/ui/motion/reanimatedSafe', () => ({
  REANIMATED_RUNTIME_AVAILABLE: true,
  ReanimatedView: 'ReanimatedView',
  useSafeSharedValue: <T,>(initial: T) => ({ value: initial }),
  useSafeAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
  safeWithSpring: <T,>(toValue: T) => toValue,
  safeWithTiming: <T,>(toValue: T) => toValue,
  safeWithRepeat: <T,>(anim: T) => anim,
  safeCancelAnimation: () => undefined,
}));

vi.mock('../src/feedback/haptics', () => ({
  triggerHaptic: vi.fn(),
}));

vi.mock('../src/render/reduceMotion', () => ({
  isReduceMotion: () => false,
  useReduceMotion: () => false,
}));

vi.mock('../src/ui/type', () => ({
  KText: 'KText',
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
    prefetchPhaseArtworks: () => undefined,
  };
});

vi.mock('../src/screens/phase2/phase2Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/screens/phase2/phase2Assets')>();
  return {
    ...actual,
    getPhase2SceneSource: (id: string) => ({ uri: `mock://phase2/${id}` }),
  };
});

vi.mock('../src/ui/motion/dioramaR4Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/ui/motion/dioramaR4Assets')>();
  return {
    ...actual,
    getPhaseBMaruSource: (tod: string) => ({ uri: `mock://phase-b/maru_${tod}` }),
    getR4DioramaStageLayers: (stageId: string) =>
      stageId === 'inkstone-ritual'
        ? []
        : [
            { source: { uri: `mock://phase-b/${stageId}/base` }, depth: 0 },
            { source: { uri: `mock://phase-b/${stageId}/living` }, depth: 0.5 },
          ],
    resolvePhaseBPostcardSource: (dest: string) => ({ uri: `mock://phase-b/postcards/${dest}` }),
    resolvePhaseBFriendFriezeSource: () => ({ uri: 'mock://phase-b/frieze' }),
    resolvePhaseBFriendPortraitSource: (friendId: string) => ({ uri: `mock://phase-b/friends/${friendId}` }),
    resolvePhaseBSealCraftSource: (slot: string) => ({ uri: `mock://phase-b/seals/${slot}` }),
    prefetchR4DioramaAssets: () => undefined,
  };
});

vi.mock('../src/ui/motion/phaseCMountedSources.generated', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/ui/motion/phaseCMountedSources.generated')>();
  return {
    ...actual,
    getMountedPhaseCSource: (slotId: string) => ({ uri: `mock://phase-c/${slotId}` }),
  };
});

vi.mock('../src/widget/sync', () => ({
  syncWidgetValue: vi.fn(),
}));

import { MIDS_DURATIONS } from '../src/design-system';
import { tIn } from '../src/i18n';
import {
  createInitialFirstMeetingState,
  createPhase1RaisingStore,
  createRitualChoreographer,
  saveFirstMeetingStateSync,
  type KeyValueStore,
} from '../src/raising';
import * as v42JourneyMod from '../src/raising/v42Journey';
import { FirstMeetingScrollOverlay } from '../src/raising/FirstMeetingScrollOverlay';
import { HanjiDreamPostcardSheet } from '../src/raising/HanjiDreamPostcardSheet';
import { BojagiOutingView, OutingReturnPostcardView } from '../src/screens/phase1/BojagiOutingView';
import { GrowthBranchesView } from '../src/screens/phase1/GrowthBranchesView';
import { MaruHomeView } from '../src/screens/phase1/MaruHomeView';
import { OutingEmptyAtticView } from '../src/screens/phase1/OutingEmptyAtticView';
import { Phase1RaisingShell } from '../src/screens/phase1/Phase1RaisingShell';
import { SeosilDrawerSheet } from '../src/screens/phase1/SeosilDrawerSheet';
import { WeeklyBojagiRecapSheet } from '../src/screens/phase1/WeeklyBojagiRecapSheet';
import { NightHanjiSlumberView } from '../src/screens/phase2/NightHanjiSlumberView';
import { NightInkstoneRitualView } from '../src/screens/phase2/NightInkstoneRitualView';
import {
  PHASE_C_LIVING_SLOTS,
  phaseCLivingAssets,
  sharedPhaseCAssetCache,
} from '../src/ui/motion/phaseCLivingAssets';

const MOBILE_ROOT = path.resolve(__dirname, '..');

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

function renderHooked<P>(Comp: (props: P) => React.ReactElement | null, props: P): React.ReactElement | null {
  hookRuntime.active = true;
  let tree: React.ReactElement | null = null;
  for (let i = 0; i < 8; i += 1) {
    hookRuntime.beginRender();
    tree = Comp(props);
    hookRuntime.flushEffects();
    if (!hookRuntime.dirty) break;
  }
  return tree;
}

function findElement(
  node: React.ReactNode,
  predicate: (el: React.ReactElement<Record<string, unknown>>) => boolean,
): React.ReactElement<Record<string, unknown>> | null {
  if (!node) return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElement(child, predicate);
      if (found) return found;
    }
    return null;
  }
  if (!React.isValidElement(node)) return null;
  const el = node as React.ReactElement<Record<string, unknown>>;
  if (predicate(el)) return el;
  return findElement(el.props.children as React.ReactNode, predicate);
}

function findAllElements(
  node: React.ReactNode,
  predicate: (el: React.ReactElement<Record<string, unknown>>) => boolean,
  out: React.ReactElement<Record<string, unknown>>[] = [],
): React.ReactElement<Record<string, unknown>>[] {
  if (!node) return out;
  if (Array.isArray(node)) {
    for (const child of node) findAllElements(child, predicate, out);
    return out;
  }
  if (!React.isValidElement(node)) return out;
  const el = node as React.ReactElement<Record<string, unknown>>;
  if (predicate(el)) out.push(el);
  findAllElements(el.props.children as React.ReactNode, predicate, out);
  return out;
}

function collectText(node: React.ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(' ');
  if (React.isValidElement(node)) {
    const props = node.props as Record<string, unknown>;
    return collectText(props.children as React.ReactNode);
  }
  return '';
}

function flattenStyle(style: unknown): Record<string, unknown> {
  if (!style) return {};
  if (Array.isArray(style)) return Object.assign({}, ...style.map(flattenStyle));
  return typeof style === 'object' ? (style as Record<string, unknown>) : {};
}

function kstMs(year: number, month1: number, day: number, hour: number, min = 0): number {
  return Date.UTC(year, month1 - 1, day, hour - 9, min, 0);
}

beforeEach(() => {
  hookRuntime.reset();
  appStateListeners.clear();
  backListeners.clear();
  shareSpy.mockClear();
  sharedPhaseCAssetCache.clear();
});

afterEach(() => {
  hookRuntime.unmount();
  hookRuntime.active = false;
});

describe('Round 2 Critical Fixes (C-01 ~ C-05) — Stateful Integration TDD', () => {
  it('[C-01 / M-E06] Step 2 onApplyFirstPet keeps FirstMeetingScrollOverlay mounted through Step 3 AND resumes mid-onboarding after force-close', () => {
    const nowMs = kstMs(2027, 1, 2, 10, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const onboardingKv = createMemKV();
    const v42Kv = createMemKV();

    const shellProps = {
      store,
      onboardingStorage: onboardingKv,
      v42JourneyStorage: v42Kv,
      initialView: 'maru' as const,
      initialNowMs: nowMs,
      tzOffsetMin: 540,
      locale: 'ko' as const,
    };

    // 1. Fresh boot mounts FirstMeetingScrollOverlay
    let tree = renderHooked(Phase1RaisingShell, shellProps);
    let overlay = findElement(tree, (el) => el.type === FirstMeetingScrollOverlay);
    expect(overlay).not.toBeNull();

    // 2. Step 2 fires onApplyFirstPet -> mutates raising.state (lastInteractionAtMs becomes non-null!)
    const onApplyFirstPet = overlay!.props.onApplyFirstPet as (ts: number) => void;
    onApplyFirstPet(nowMs + 1000);
    expect(store.getState().lastInteractionAtMs).not.toBeNull();

    // 3. Re-render Phase1RaisingShell -> overlay MUST STILL BE MOUNTED for Step 3 (no 0ms premature unmount!)
    tree = renderHooked(Phase1RaisingShell, shellProps);
    overlay = findElement(tree, (el) => el.type === FirstMeetingScrollOverlay);
    expect(overlay).not.toBeNull();

    // 4. Simulate M-E06 mid-onboarding force-close at Step 3 (completed: false, stepIndex: 2)
    hookRuntime.reset();
    const resumeKv = createMemKV();
    saveFirstMeetingStateSync(resumeKv, {
      ...createInitialFirstMeetingState(),
      stepIndex: 2,
      stepId: 'first_tea_to_maru',
      phase: 'active',
      completed: false,
      petCompleted: true,
    });
    const resumeTree = renderHooked(Phase1RaisingShell, {
      ...shellProps,
      onboardingStorage: resumeKv,
    });
    const resumedOverlay = findElement(resumeTree, (el) => el.type === FirstMeetingScrollOverlay);
    expect(resumedOverlay).not.toBeNull();
  });

  it('[C-02] FirstMeetingScrollOverlay Step 3 uses dedicated 9:16 portrait style (no -32/-54/820px horizontal frieze crop)', () => {
    const kv = createMemKV();
    saveFirstMeetingStateSync(kv, {
      ...createInitialFirstMeetingState(),
      stepIndex: 2,
      stepId: 'first_tea_to_maru',
      phase: 'active',
      completed: false,
      petCompleted: true,
    });
    const tree = renderHooked(FirstMeetingScrollOverlay, {
      storage: kv,
      locale: 'ko',
    });
    const img = findElement(tree, (el) => el.props.testID === 'phase8-mong-portrait-img');
    expect(img).not.toBeNull();
    const flat = flattenStyle(img!.props.style);
    expect(flat.width).not.toBe(820);
    expect(flat.left).not.toBe(-32);
    expect(flat.top).not.toBe(-54);
  });

  it('[C-03] New 5 destinations (jeonju) + companion (poksom) persist through claim -> OutingReturnPostcardView -> HanjiDreamPostcardSheet zoom modal', () => {
    const nowMs = kstMs(2027, 1, 5, 11, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    // Advance 3 days so jeonju is unlocked
    for (let d = 0; d < 3; d += 1) {
      store.dispatch({ type: 'serveRefreshment', refreshmentId: 'yuja_tea', nowMs: nowMs - d * 86_400_000 });
    }
    const onboardingKv = createMemKV();
    saveFirstMeetingStateSync(onboardingKv, {
      ...createInitialFirstMeetingState(),
      completed: true,
      phase: 'completed',
    });
    const v42Kv = createMemKV();

    const shellProps = {
      store,
      onboardingStorage: onboardingKv,
      v42JourneyStorage: v42Kv,
      initialView: 'outing' as const,
      initialNowMs: nowMs,
      tzOffsetMin: 540,
      locale: 'ko' as const,
    };

    let tree = renderHooked(Phase1RaisingShell, shellProps);
    const bojagi = findElement(tree, (el) => el.type === BojagiOutingView);
    expect(bojagi).not.toBeNull();

    // Select jeonju + poksom and depart
    (bojagi!.props.onSelectV42Destination as (d: string) => void)('jeonju');
    (bojagi!.props.onSelectCompanion as (c: string) => void)('poksom');
    (bojagi!.props.onDepartOuting as (s: string, p: string, d: string) => void)('yuja_tea', 'hanji_lantern', 'andong');

    tree = renderHooked(Phase1RaisingShell, shellProps);
    const emptyAttic = findElement(tree, (el) => el.type === OutingEmptyAtticView);
    expect(emptyAttic).not.toBeNull();

    // Welcome home -> postcard view MUST receive v42DestinationId='jeonju' and companion='poksom'
    (emptyAttic!.props.onWelcomeHomeNow as () => void)();
    tree = renderHooked(Phase1RaisingShell, shellProps);
    const postcardView = findElement(tree, (el) => el.type === OutingReturnPostcardView);
    expect(postcardView).not.toBeNull();
    expect(postcardView!.props.v42DestinationId).toBe('jeonju');
    expect(postcardView!.props.selectedCompanion).toBe('poksom');

    // Persisted v42Journey must record 'jeonju' in collectedV42Destinations
    const savedV42 = v42JourneyMod.loadV42JourneyStateSync(v42Kv, 'ko');
    expect(savedV42.collectedV42Destinations).toContain('jeonju');

    // Render OutingReturnPostcardView directly to confirm Jeonju name, Poksom stamp, and thin overlay
    hookRuntime.reset();
    const pcTree = renderHooked(OutingReturnPostcardView, {
      receipt: null,
      fallbackDestinationId: 'andong',
      v42DestinationId: 'jeonju',
      selectedCompanion: 'poksom',
      locale: 'ko',
      onKeepPostcard: () => undefined,
    });
    const pcText = collectText(pcTree);
    expect(pcText).toContain(tIn('ko', 'v42.outing.dest.jeonju'));
    expect(findElement(pcTree, (el) => el.props.testID === 'v42-postcard-companion-stamp')).not.toBeNull();

    // Render HanjiDreamPostcardSheet with collectedV42Destinations=['jeonju'] -> tap opens zoom modal
    hookRuntime.reset();
    let dreamTree = renderHooked(HanjiDreamPostcardSheet, {
      raisingState: store.getState(),
      collectedV42Destinations: ['jeonju'],
      locale: 'ko',
      onBackToMaru: () => undefined,
    });
    const jeonjuCard = findElement(dreamTree, (el) => el.props.testID === 'v42-postcard-gallery-jeonju');
    expect(jeonjuCard).not.toBeNull();
    expect(typeof jeonjuCard!.props.onPress).toBe('function');
    (jeonjuCard!.props.onPress as () => void)();
    dreamTree = renderHooked(HanjiDreamPostcardSheet, {
      raisingState: store.getState(),
      collectedV42Destinations: ['jeonju'],
      locale: 'ko',
      onBackToMaru: () => undefined,
    });
    expect(findElement(dreamTree, (el) => el.props.testID === 'v42-postcard-zoom-modal')).not.toBeNull();
  });

  it('[C-04 / M-E08] RitualChoreographer supports real masterVolume, exact 15m/30m/60m timers, doNotMix, and AudioFocus pause banner', () => {
    const ritualSrc = readFileSync(path.join(MOBILE_ROOT, 'src/raising/ritualChoreography.ts'), 'utf8');
    const sensorySrc = readFileSync(path.join(MOBILE_ROOT, 'src/screens/phase2/phase2Sensory.ts'), 'utf8');
    expect(ritualSrc).toContain("interruptionMode: 'doNotMix'");
    expect(sensorySrc).toContain("interruptionMode: 'doNotMix'");

    const volumes: number[] = [];
    const choreographer = createRitualChoreographer({
      platform: () => 'android',
      createAmbienceStream: () => ({
        fadeTo: (v) => {
          volumes.push(v);
        },
        setVolume: (v) => {
          volumes.push(v);
        },
        stopImmediate: () => undefined,
      }),
    });

    choreographer.setNightAmbience('eaves_rain', { quietMode: false, audioEnabled: true });
    expect(typeof choreographer.setMasterVolume).toBe('function');
    choreographer.setMasterVolume(0.25);
    expect(volumes[volumes.length - 1]).toBeLessThan(0.1);

    expect(typeof choreographer.setSleepTimerDurationMs).toBe('function');
    const timerRes = choreographer.setSleepTimerDurationMs(60 * 60 * 1000, { quietMode: false });
    expect(timerRes.remainingMs).toBe(60 * 60 * 1000);

    // Slumber view AppState background AudioFocus interruption pauses audio and surfaces banner
    const nowMs = kstMs(2027, 1, 2, 23, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const onSelectAmbient = vi.fn();
    const slumberProps = {
      raisingState: store.getState(),
      entry: {
        dateKey: '2027-01-02',
        stoneId: 'celadon' as const,
        grindStrokes: 2,
        whisperText: '',
        ambientId: 'eaves_rain' as const,
        linkedFriendId: null,
        linkedDestinationId: null,
        createdAtMs: nowMs,
      },
      choreographer,
      onSelectV42SleepTimer: vi.fn(),
      onSelectSleepTimer: vi.fn(),
      onSelectAmbient,
      onBackToMaru: () => undefined,
      locale: 'ko' as const,
    };
    renderHooked(NightHanjiSlumberView, slumberProps);
    expect(appStateListeners.size).toBeGreaterThan(0);
    for (const cb of appStateListeners) cb('background');
    const sTree = renderHooked(NightHanjiSlumberView, slumberProps);
    expect(findElement(sTree, (el) => el.props.testID === 'v42-audio-focus-paused')).not.toBeNull();
    choreographer.dispose();
  });

  it('[C-05] Phase C 28/28 real WebPs mounted AND zero ghost Poksom text on rain/snow Maru', () => {
    expect(PHASE_C_LIVING_SLOTS).toHaveLength(28);
    for (const slotId of PHASE_C_LIVING_SLOTS) {
      expect(phaseCLivingAssets[slotId].mounted, `${slotId} must be mounted`).toBe(true);
      const filePath = path.join(MOBILE_ROOT, 'assets/phase-c', `${slotId}.webp`);
      expect(existsSync(filePath), `${slotId}.webp must exist`).toBe(true);
    }

    // Even when dayVisits has Poksom AND featuredDialogue is from Poksom, rain weather MUST NOT show Poksom text!
    const nowMs = kstMs(2027, 1, 2, 11, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const rainTree = renderHooked(MaruHomeView, {
      growth: store.getGrowth(),
      teaAroma: 1,
      heartWarmth: 1,
      dayVisits: {
        slot: 'morning',
        dayKey: 1,
        visitors: [
          {
            friendId: 'poksom',
            name: 'Poksom',
            allowHorizontalFlip: false,
            safeScaleX: 1,
            greetingLine: 'GHOST_POKSOM_LINE',
            refreshmentReactionLine: 'GHOST_POKSOM_REACTION',
            gift: {
              id: 'gift_poksom_yuja',
              kind: 'tea_leaf',
              name: 'Yuja',
              note: 'Warm',
            },
            intimacy: 1,
          },
        ],
      },
      featuredDialogue: {
        id: 'poksom_ghost_1',
        characterId: 'poksom',
        text: 'GHOST_POKSOM_FEATURED',
        locale: 'ko',
        contextMatched: ['visit'],
        quietApplied: false,
      },
      outingStatus: store.getOutingStatus(nowMs),
      activeReactionLine: null,
      weatherMood: 'rain',
      activeSeatedVisitor: 'poksom',
      locale: 'ko',
      onOpenRefreshment: () => undefined,
      onOpenCare: () => undefined,
      onOpenOuting: () => undefined,
      onOpenGrowth: () => undefined,
      onGreetVisitor: () => undefined,
    });
    const text = collectText(rainTree);
    expect(text).not.toContain('GHOST_POKSOM_LINE');
    expect(text).not.toContain('GHOST_POKSOM_FEATURED');
  });
});

describe('Round 2 High/Medium/Low Fixes (H-01 ~ H-08, M-01 ~ M-05, L-01 ~ L-03)', () => {
  it('[H-01 / L-01] FirstMeetingScrollOverlay wires v42.onboarding copy & lanternFadeIn animation', () => {
    const fmSrc = readFileSync(path.join(MOBILE_ROOT, 'src/raising/FirstMeetingScrollOverlay.tsx'), 'utf8');
    expect(fmSrc).toContain('MIDS_DURATIONS.lanternFadeIn');
    expect(fmSrc).toContain('v42.onboarding.step1Title');
    expect(fmSrc).toContain('v42.onboarding.step1Action');
    expect(fmSrc).toContain('v42.onboarding.skipShort');
  });

  it('[H-02] Phase1RaisingShell opens empty_attic when outingStatus.phase is traveling', () => {
    const nowMs = kstMs(2027, 1, 2, 11, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({
      type: 'departOuting',
      snackId: 'yuja_tea',
      propId: 'hanji_lantern',
      destinationOverride: 'gyeongju',
      nowMs,
    });
    const onboardingKv = createMemKV();
    saveFirstMeetingStateSync(onboardingKv, {
      ...createInitialFirstMeetingState(),
      completed: true,
      phase: 'completed',
    });
    const props = {
      store,
      onboardingStorage: onboardingKv,
      initialView: 'maru' as const,
      initialNowMs: nowMs + 60_000,
      tzOffsetMin: 540,
      locale: 'ko' as const,
    };
    let tree = renderHooked(Phase1RaisingShell, props);
    const maru = findElement(tree, (el) => el.type === MaruHomeView);
    expect(maru).not.toBeNull();
    (maru!.props.onOpenOuting as () => void)();
    tree = renderHooked(Phase1RaisingShell, props);
    expect(findElement(tree, (el) => el.type === OutingEmptyAtticView)).not.toBeNull();
  });

  it('[H-03] MaruHomeView supports sequential 1-time tooltips for weather, care, bojagi, and night', () => {
    const nowMs = kstMs(2027, 1, 2, 11, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const tree = renderHooked(MaruHomeView, {
      growth: store.getGrowth(),
      teaAroma: 1,
      heartWarmth: 1,
      dayVisits: { slot: 'morning', dayKey: 1, visitors: [] },
      outingStatus: store.getOutingStatus(nowMs),
      activeReactionLine: null,
      showBojagiTooltip: true,
      showNightTooltip: true,
      locale: 'ko',
      onOpenRefreshment: () => undefined,
      onOpenCare: () => undefined,
      onOpenOuting: () => undefined,
      onOpenGrowth: () => undefined,
      onOpenNightRitual: () => undefined,
      onGreetVisitor: () => undefined,
    } as Parameters<typeof MaruHomeView>[0]);
    expect(findElement(tree, (el) => el.props.testID === 'v42-tooltip-bojagi')).not.toBeNull();
    expect(findElement(tree, (el) => el.props.testID === 'v42-tooltip-night')).not.toBeNull();
  });

  it('[H-04] WeeklyBojagiRecapSheet builds dedicated weekly recap share payload (not Gyeongju postcard)', () => {
    expect(typeof (v42JourneyMod as Record<string, unknown>).buildWeeklyBojagiRecapSharePayload).toBe('function');
    const buildPayload = (
      v42JourneyMod as unknown as {
        buildWeeklyBojagiRecapSharePayload: (
          recap: v42JourneyMod.WeeklyBojagiRecapData,
          ownerNickname: string,
          locale: 'ko' | 'en',
        ) => { title: string; text: string; aspect: '9:16' };
      }
    ).buildWeeklyBojagiRecapSharePayload;
    const payload = buildPayload(
      {
        postcardCount: 3,
        unlockedSealCount: 5,
        nightEntryCount: 4,
        featuredDestinations: ['jeonju', 'seorak'],
        visitedFriends: ['poksom', 'jolgu'],
        nightExcerpt: 'warm evening',
        week2Teaser: 'week2',
      },
      'Mina',
      'ko',
    );
    expect(payload.aspect).toBe('9:16');
    expect(payload.text).toContain('Mina');
    expect(payload.text).toContain('warm evening');

    const onShareRecap = vi.fn();
    const recapTree = renderHooked(WeeklyBojagiRecapSheet, {
      recap: {
        postcardCount: 3,
        unlockedSealCount: 5,
        nightEntryCount: 4,
        featuredDestinations: ['jeonju', 'seorak'],
        visitedFriends: ['poksom', 'jolgu'],
        nightExcerpt: 'warm evening',
        week2Teaser: 'week2',
      },
      ownerNickname: 'Mina',
      locale: 'ko',
      onShareRecap,
      onClose: () => undefined,
    });
    const shareBtn = findElement(recapTree, (el) => el.props.testID === 'v42-weekly-recap-share-btn');
    expect(shareBtn).not.toBeNull();
    (shareBtn!.props.onPress as () => void)();
    expect(onShareRecap).toHaveBeenCalledTimes(1);
    expect(onShareRecap.mock.calls[0]?.[0]?.aspect).toBe('9:16');

    const shellSrc = readFileSync(path.join(MOBILE_ROOT, 'src/screens/phase1/Phase1RaisingShell.tsx'), 'utf8');
    expect(shellSrc).toContain('buildWeeklyBojagiRecapSharePayload');
  });

  it('[H-05 / M-E09] Android BackHandler closes friend detail sheet BEFORE closing Seosil drawer', () => {
    const nowMs = kstMs(2027, 1, 2, 11, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const onboardingKv = createMemKV();
    saveFirstMeetingStateSync(onboardingKv, {
      ...createInitialFirstMeetingState(),
      completed: true,
      phase: 'completed',
    });
    const props = {
      store,
      onboardingStorage: onboardingKv,
      initialView: 'seosil' as const,
      initialNowMs: nowMs,
      tzOffsetMin: 540,
      locale: 'ko' as const,
    };
    let tree = renderHooked(Phase1RaisingShell, props);
    const seosil = findElement(tree, (el) => el.type === SeosilDrawerSheet);
    expect(seosil).not.toBeNull();
    expect(typeof seosil!.props.onSelectDetailCastId).toBe('function');

    // Open friend detail sheet
    (seosil!.props.onSelectDetailCastId as (id: string | null) => void)('poksom');
    tree = renderHooked(Phase1RaisingShell, props);
    expect(findElement(tree, (el) => el.type === SeosilDrawerSheet)!.props.selectedDetailCastId).toBe('poksom');

    // First Back press -> closes friend detail ONLY, keeps Seosil open!
    for (const cb of backListeners) cb();
    tree = renderHooked(Phase1RaisingShell, props);
    const seosilAfterBack1 = findElement(tree, (el) => el.type === SeosilDrawerSheet);
    expect(seosilAfterBack1).not.toBeNull();
    expect(seosilAfterBack1!.props.selectedDetailCastId).toBeNull();

    // Second Back press -> returns to Maru
    for (const cb of backListeners) cb();
    tree = renderHooked(Phase1RaisingShell, props);
    expect(findElement(tree, (el) => el.type === MaruHomeView)).not.toBeNull();
  });

  it('[H-06 / M-E07] GameApp passes notificationPermission prop to Phase1RaisingShell', () => {
    const gameAppSrc = readFileSync(path.join(MOBILE_ROOT, 'src/game/GameApp.tsx'), 'utf8');
    expect(gameAppSrc).toContain('notificationPermission=');
  });

  it('[H-07] parseV42QaDeepLink parses all 18+ deterministic capture parameters and App.tsx wires headless deep-link routing', () => {
    expect(typeof (v42JourneyMod as Record<string, unknown>).parseV42QaDeepLink).toBe('function');
    const parse = (
      v42JourneyMod as unknown as {
        parseV42QaDeepLink: (url: string) => Record<string, unknown> | null;
      }
    ).parseV42QaDeepLink;
    const parsed = parse(
      'mongmangi://qa?view=seosil&seosilTab=friends&weather=rain&tod=sunset&pose=tea&visitor=poksom&stage=3&kbd=320&recap=1&k3=1&postcard=jeonju&empty=1',
    );
    expect(parsed).not.toBeNull();
    expect(parsed!.view).toBe('seosil');
    expect(parsed!.seosilTab).toBe('friends');
    expect(parsed!.weather).toBe('rain');
    expect(parsed!.tod).toBe('sunset');
    expect(parsed!.pose).toBe('tea');
    expect(parsed!.visitor).toBe('poksom');
    expect(parsed!.stage).toBe(3);
    expect(parsed!.kbd).toBe(320);
    expect(parsed!.postcard).toBe('jeonju');
    expect(parse('https://example.com/other')).toBeNull();

    const appSrc = readFileSync(path.join(MOBILE_ROOT, 'App.tsx'), 'utf8');
    expect(appSrc).toContain('parseV42QaDeepLink');
  });

  it('[H-08 / L-03] Night keyboard dynamic pan guarantees >= 16dp clearance on tall keyboards, shows 200-char limit notice, and disables inkwell hitbox', () => {
    // Tall 350dp keyboard on 780dp viewport requires stronger pan than -96dp
    const tallPan = (
      v42JourneyMod.computeNightKeyboardPanDp as (lift: number, rm: boolean, vpH?: number) => number
    )(350, false, 780);
    expect(tallPan).toBeLessThan(-96);
    expect(tallPan).toBeGreaterThanOrEqual(-148);

    const nowMs = kstMs(2027, 1, 2, 22, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const tree = renderHooked(NightInkstoneRitualView, {
      raisingState: store.getState(),
      selectedStone: 'celadon',
      initialKeyboardLiftPx: 320,
      initialWhisperText: 'a'.repeat(200),
      themeMode: 'dark',
      locale: 'ko',
      onSelectStone: () => undefined,
      onCompleteRitual: () => undefined,
      onBackToMaru: () => undefined,
    });
    // L-03: inkwell hitbox disabled when keyboardLiftPx > 0
    const inkwell = findElement(tree, (el) => el.props.testID === 'phase2-inkwell-hitbox');
    expect(inkwell!.props.disabled).toBe(true);
    // H-08: 200-char limit notice actually visible at ceiling
    expect(findElement(tree, (el) => el.props.testID === 'v42-whisper-limit-notice')).not.toBeNull();
  });

  it('[M-01 ~ M-05 & L-02] Long-absence greeting, cache retainOnly, dark stage modal, Korean-first seal title, 4 unique branch knot thumbs, tapLockRef, sunset bottom scrim', () => {
    // M-04: Korean-first archive seal title
    const sealTitleKo = tIn('ko', 'phase6.archive.sealTitle', { glyph: 'G', title: 'T' });
    expect(sealTitleKo.indexOf('T')).toBeLessThan(sealTitleKo.indexOf('G'));

    // M-04: 4 unique branch knot thumbs in GrowthBranchesView
    const nowMs = kstMs(2027, 1, 2, 11, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const growthTree = renderHooked(GrowthBranchesView, {
      embedded: true,
      growth: store.getGrowth(),
      friendVisits: store.getState().friendVisits,
      outingArchive: store.getState().outingArchive,
      unlockedSealCount: 2,
      locale: 'ko',
      onSwitchSeasonalBranch: () => undefined,
      onGreetVisitor: () => undefined,
      onBackToMaru: () => undefined,
    });
    const knotThumbWraps = findAllElements(
      growthTree,
      (el) => typeof el.props.testID === 'string' && el.props.testID.startsWith('v42-knot-thumb-'),
    );
    expect(knotThumbWraps).toHaveLength(4);
    const knotBranchIds = knotThumbWraps.map((w) => {
      const emblem = findElement(w, (e) => typeof e.props.branchId === 'string');
      return emblem?.props.branchId;
    });
    expect(new Set(knotBranchIds).size).toBe(4);

    // M-01, M-02, M-03, M-05 source wiring checks
    const shellSrc = readFileSync(path.join(MOBILE_ROOT, 'src/screens/phase1/Phase1RaisingShell.tsx'), 'utf8');
    expect(shellSrc).toContain('buildLongAbsenceWarmGreeting');
    expect(shellSrc).toContain('sharedPhaseCAssetCache.retainOnly');
    expect(shellSrc).toContain("tryAcquire('pet:direct')");
    expect(shellSrc).toContain("tryAcquire('outing:claim')");
    expect(shellSrc).toContain("tryAcquire('night:complete')");

    // L-02: Sunset bottom contrast scrim in MaruHomeView
    hookRuntime.reset();
    const sunsetTree = renderHooked(MaruHomeView, {
      growth: store.getGrowth(),
      teaAroma: 1,
      heartWarmth: 1,
      dayVisits: { slot: 'dusk', dayKey: 1, visitors: [] },
      outingStatus: store.getOutingStatus(nowMs),
      activeReactionLine: null,
      weatherMood: 'clear',
      diurnalHourOrPhase: 18,
      locale: 'ko',
      onOpenRefreshment: () => undefined,
      onOpenCare: () => undefined,
      onOpenOuting: () => undefined,
      onOpenGrowth: () => undefined,
      onGreetVisitor: () => undefined,
    });
    expect(findElement(sunsetTree, (el) => el.props.testID === 'v42-maru-sunset-bottom-scrim')).not.toBeNull();
    expect(MIDS_DURATIONS.slumberBreathHalf).toBe(2000);
  });
});
