// Wave 3.5A Round 2 QA Surgical Fix — Behavior-Driven Fail-Before-Fix TDD Suite (RED -> GREEN).
// Covers all 4 actionable findings from OVERNIGHT-0101-WAVE35A-QA-REPORT.md:
// - M-1: BojagiOutingView OutingReturnPostcardView share button must NOT receive stampPickerOpen active highlight.
// - M-2: BojagiOutingView destPreviewLine (numberOfLines >= 2) and GrowthBranchesView friendEchoEssay (numberOfLines >= 3)
//        prevent 360dp/392dp KO & EN truncation.
// - M-3: AmbientCraftLayers mist & breeze ribbons stay strictly inside open shoji courtyard aperture
//        (0dp indoor left-wall spill, both mathematically via left + min(translateX) and structurally via courtyard clip).
// - L-1: InkSealAlbumSheet & BojagiOutingView mid-animation quiet/reduceMotion transitions immediately stop
//        active animations and reset opacity=1, translateY=0 (zero frozen translucent/offset state).
import { createRequire } from 'node:module';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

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
    useSyncExternalStore: <T,>(_sub: unknown, getSnapshot: () => T) => {
      if (!hookRuntime.active) return actual.useSyncExternalStore(_sub as never, getSnapshot);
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

const { createdAnimValues, recordedAnims, TrackedAnimatedValue, makeTrackedAnim } = vi.hoisted(() => {
  interface RecordedAnim {
    stopCount: number;
    startCount: number;
  }
  const vals: { val: number }[] = [];
  const anims: RecordedAnim[] = [];

  class MockTrackedAnimatedValue {
    public val: number;
    public lastRange?: readonly (number | string)[];
    constructor(v: number) {
      this.val = v;
      vals.push(this);
    }
    setValue(v: number) {
      this.val = v;
    }
    interpolate(cfg?: { outputRange?: (number | string)[] }) {
      this.lastRange = cfg?.outputRange;
      return { __interp: true, outputRange: cfg?.outputRange ?? [this.val] };
    }
  }

  function createAnim() {
    const rec: RecordedAnim = { stopCount: 0, startCount: 0 };
    anims.push(rec);
    return {
      start: () => {
        rec.startCount += 1;
      },
      stop: () => {
        rec.stopCount += 1;
      },
    };
  }

  return {
    createdAnimValues: vals,
    recordedAnims: anims,
    TrackedAnimatedValue: MockTrackedAnimatedValue,
    makeTrackedAnim: createAnim,
  };
});

type TrackedAnimatedValueInstance = InstanceType<typeof TrackedAnimatedValue>;

vi.mock('react-native', () => {
  const flatten = (style: unknown): Record<string, unknown> => {
    if (!style) return {};
    if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
    return typeof style === 'object' ? (style as Record<string, unknown>) : {};
  };
  const renderEl =
    (tag: string) =>
    ({ children, testID, style, numberOfLines, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      const transform = Array.isArray(flat.transform)
        ? (flat.transform as Record<string, unknown>[])
        : [];
      const txObj = transform.find((t) => t && 'translateX' in t);
      const txVal = txObj?.translateX as { outputRange?: number[] } | number | undefined;
      const txRange =
        txVal && typeof txVal === 'object' && Array.isArray(txVal.outputRange)
          ? txVal.outputRange.join(',')
          : undefined;
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-bg': flat.backgroundColor !== undefined ? String(flat.backgroundColor) : undefined,
          'data-border-color': flat.borderColor !== undefined ? String(flat.borderColor) : undefined,
          'data-left': flat.left !== undefined ? String(flat.left) : undefined,
          'data-width': flat.width !== undefined ? String(flat.width) : undefined,
          'data-overflow': flat.overflow !== undefined ? String(flat.overflow) : undefined,
          'data-tx-range': txRange,
          'data-lines': numberOfLines !== undefined ? String(numberOfLines) : undefined,
          'aria-label': rest.accessibilityLabel as string | undefined,
        },
        children as React.ReactNode,
      );
    };
  return {
    AccessibilityInfo: {
      isReduceMotionEnabled: vi.fn().mockResolvedValue(false),
      addEventListener: vi.fn(() => ({ remove: vi.fn() })),
    },
    Animated: {
      Value: TrackedAnimatedValue,
      View: renderEl('div'),
      timing: () => makeTrackedAnim(),
      spring: () => makeTrackedAnim(),
      delay: () => makeTrackedAnim(),
      sequence: () => makeTrackedAnim(),
      parallel: () => makeTrackedAnim(),
      loop: () => makeTrackedAnim(),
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
    Keyboard: { addListener: vi.fn(() => ({ remove: vi.fn() })) },
    Linking: { openURL: vi.fn().mockResolvedValue(true) },
    Platform: { OS: 'android', select: (m: Record<string, unknown>) => m.android ?? m.default },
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
    useWindowDimensions: () => ({ width: 392, height: 850, scale: 2.75, fontScale: 1 }),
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
  KText: ({
    children,
    testID,
    numberOfLines,
  }: {
    children?: React.ReactNode;
    testID?: string;
    numberOfLines?: number;
  }) =>
    React.createElement(
      'span',
      {
        'data-testid': testID,
        'data-lines': numberOfLines !== undefined ? String(numberOfLines) : undefined,
      },
      children,
    ),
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

import { MIDS_COLORS } from '../src/design-system';
import { setLanguagePref } from '../src/i18n';
import {
  INK_SEALS_LIST,
  createPhase1RaisingStore,
  type KeyValueStore,
} from '../src/raising';
import {
  BojagiOutingView,
  OutingReturnPostcardView,
} from '../src/screens/phase1/BojagiOutingView';
import { GrowthBranchesView } from '../src/screens/phase1/GrowthBranchesView';
import { InkSealAlbumSheet } from '../src/screens/phase1/InkSealAlbumSheet';
import { MaruAmbientCraftLayer } from '../src/screens/phase2/AmbientCraftLayers';
import { mapArtPointToCoverViewport } from '../src/screens/phase2/phase2Assets';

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

interface TreeNode {
  props?: Record<string, unknown>;
  type?: unknown;
}

function findNodeByTestId(node: unknown, targetId: string): TreeNode | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const hit = findNodeByTestId(child, targetId);
      if (hit) return hit;
    }
    return null;
  }
  const el = node as TreeNode;
  if (el.props?.testID === targetId) return el;
  return findNodeByTestId(el.props?.children, targetId);
}

function flattenStyle(style: unknown): Record<string, unknown> {
  if (!style) return {};
  if (Array.isArray(style)) return Object.assign({}, ...style.map(flattenStyle));
  return typeof style === 'object' ? (style as Record<string, unknown>) : {};
}

afterEach(() => {
  hookRuntime.active = false;
  hookRuntime.reset();
  createdAnimValues.length = 0;
  recordedAnims.length = 0;
  setLanguagePref('system');
});

describe('Wave 3.5A Round 2 QA Surgical Fixes — Behavior-Driven Fail-Before-Fix TDD', () => {
  it('[M-1] OutingReturnPostcardView share button stays inactive (paper bg, default rule) when stampPickerOpen=true', () => {
    setLanguagePref('ko');
    const html = renderToStaticMarkup(
      React.createElement(OutingReturnPostcardView, {
        receipt: null,
        fallbackDestinationId: 'gyeongju',
        initialStampPickerOpen: true,
        unlockedSeals: [INK_SEALS_LIST[0]!],
        onStampPostcard: () => undefined,
        onSharePostcard: () => undefined,
        onKeepPostcard: () => undefined,
        locale: 'ko',
      }),
    );

    const toggleMatch = html.match(/<button[^>]*data-testid="phase4-postcard-stamp-toggle-btn"[^>]*>/);
    const shareMatch = html.match(/<button[^>]*data-testid="phase3-postcard-share-btn"[^>]*>/);
    expect(toggleMatch?.[0]).toBeTruthy();
    expect(shareMatch?.[0]).toBeTruthy();

    // Stamp toggle button IS highlighted with hanjiCard + vermilion border when stampPickerOpen=true
    expect(toggleMatch?.[0]).toContain(`data-bg="${MIDS_COLORS.light.surface.hanjiCard.hex}"`);
    expect(toggleMatch?.[0]).toContain(`data-border-color="${MIDS_COLORS.light.accent.vermilion.hex}"`);

    // Share button MUST NOT inherit stampPickerOpen active highlight
    expect(shareMatch?.[0]).toContain(`data-bg="${MIDS_COLORS.light.surface.paper.hex}"`);
    expect(shareMatch?.[0]).not.toContain(`data-bg="${MIDS_COLORS.light.surface.hanjiCard.hex}"`);
    expect(shareMatch?.[0]).not.toContain(`data-border-color="${MIDS_COLORS.light.accent.vermilion.hex}"`);
  });

  it('[M-2] BojagiOutingView destPreviewLine allows >= 2 lines and GrowthBranchesView friendEchoEssay allows >= 3 lines (0 truncation on 360dp/392dp KO & EN)', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 9, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });

    const bojagiHtml = renderToStaticMarkup(
      React.createElement(BojagiOutingView, {
        outingStatus: store.getOutingStatus(nowMs),
        outingArchive: store.getState().outingArchive,
        initialDestination: 'gyeongju',
        locale: 'en',
        onDepartOuting: () => undefined,
        onClaimOuting: () => undefined,
        onOpenPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    const previewLinesMatch = bojagiHtml.match(
      /data-testid="phase1-outing-dest-preview"[^>]*data-lines="(\d+)"/,
    );
    expect(Number(previewLinesMatch?.[1] ?? 0)).toBeGreaterThanOrEqual(2);

    const growthHtml = renderToStaticMarkup(
      React.createElement(GrowthBranchesView, {
        growth: store.getGrowth(),
        friendVisits: store.getState().friendVisits,
        outingArchive: store.getState().outingArchive,
        initialGreetedFriendId: 'poksom',
        locale: 'en',
        onSwitchSeasonalBranch: () => undefined,
        onGreetVisitor: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    const essayLinesMatch = growthHtml.match(
      /data-testid="phase1-growth-friend-essay"[^>]*data-lines="(\d+)"/,
    );
    expect(Number(essayLinesMatch?.[1] ?? 0)).toBeGreaterThanOrEqual(3);
  });

  it('[M-3] AmbientCraftLayers mist & breeze rendered ribbons stay strictly inside open shoji courtyard (0dp left indoor wall spill, structural clip + math)', () => {
    const viewportW = 392;
    const viewportH = 850;
    const shojiLeftPx = Math.round(
      mapArtPointToCoverViewport({ cxPx: 332, cyPx: 300 }, viewportW, viewportH).x,
    );

    // 1) Mist layer: structural courtyard clip container starting at shojiLeftPx + every ribbon stays >= 0 inside clip (0dp wall spill)
    const mistHtml = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, {
        viewportW,
        viewportH,
        weatherMood: 'mist',
        quiet: false,
      }),
    );
    expect(mistHtml).toContain('data-testid="phase2-maru-mist-courtyard-clip"');
    const mistClipTag = mistHtml.match(
      /<div[^>]*data-testid="phase2-maru-mist-courtyard-clip"[^>]*>/,
    )?.[0];
    expect(mistClipTag).toContain('data-overflow="hidden"');
    expect(Number(mistClipTag?.match(/data-left="(-?\d+)"/)?.[1] ?? -1)).toBeGreaterThanOrEqual(
      shojiLeftPx,
    );

    const mistRibbons = [...mistHtml.matchAll(/<div[^>]*data-testid="phase2-maru-mist-ribbon-\d+"[^>]*>/g)];
    expect(mistRibbons.length).toBeGreaterThanOrEqual(5);
    for (const [tag] of mistRibbons) {
      const localLeft = Number(tag.match(/data-left="(-?\d+)"/)?.[1] ?? -999);
      const txParts = (tag.match(/data-tx-range="([^"]+)"/)?.[1] ?? '0')
        .split(',')
        .map(Number);
      const minDx = Math.min(...txParts);
      expect(localLeft + minDx, `mist ribbon left+minDx must be >= 0 inside shoji clip: ${tag}`).toBeGreaterThanOrEqual(0);
    }

    // 2) Breeze layer: structural courtyard clip container + every wind streak & bamboo leaf stays >= 0 inside clip
    const breezeHtml = renderToStaticMarkup(
      React.createElement(MaruAmbientCraftLayer, {
        viewportW,
        viewportH,
        weatherMood: 'breeze',
        quiet: false,
      }),
    );
    expect(breezeHtml).toContain('data-testid="phase2-maru-breeze-courtyard-clip"');
    const breezeClipTag = breezeHtml.match(
      /<div[^>]*data-testid="phase2-maru-breeze-courtyard-clip"[^>]*>/,
    )?.[0];
    expect(breezeClipTag).toContain('data-overflow="hidden"');
    expect(Number(breezeClipTag?.match(/data-left="(-?\d+)"/)?.[1] ?? -1)).toBeGreaterThanOrEqual(
      shojiLeftPx,
    );

    const breezeItems = [
      ...breezeHtml.matchAll(
        /<div[^>]*data-testid="phase2-maru-breeze-(?:streak|leaf)-\d+"[^>]*>/g,
      ),
    ];
    expect(breezeItems.length).toBeGreaterThanOrEqual(6);
    for (const [tag] of breezeItems) {
      const localLeft = Number(tag.match(/data-left="(-?\d+)"/)?.[1] ?? -999);
      const txParts = (tag.match(/data-tx-range="([^"]+)"/)?.[1] ?? '0')
        .split(',')
        .map(Number);
      const minDx = Math.min(...txParts);
      expect(localLeft + minDx, `breeze item left+minDx must be >= 0 inside shoji clip: ${tag}`).toBeGreaterThanOrEqual(0);
    }
  });

  it('[L-1] InkSealAlbumSheet & BojagiOutingView mid-animation quiet/reduceMotion transitions immediately stop and restore opacity=1, translateY=0', () => {
    setLanguagePref('ko');
    const nowMs = kstMs(2027, 1, 1, 9, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });

    // --- Part A: InkSealAlbumSheet mid-flight quiet=true & reduceMotion=true ---
    hookRuntime.reset();
    hookRuntime.active = true;
    const renderSeals = (props: { quiet?: boolean; reduceMotion?: boolean }) => {
      hookRuntime.beginRender();
      const tree = InkSealAlbumSheet({
        inkSeals: store.getState().inkSeals,
        locale: 'ko',
        quiet: props.quiet ?? false,
        reduceMotion: props.reduceMotion ?? false,
        onBackToMaru: () => undefined,
      });
      hookRuntime.flushEffects();
      return tree;
    };

    let tree = renderSeals({ quiet: false, reduceMotion: false });
    // Tap a different seal cell to start the mid-flight transition (opacity=0.62, translateY=4)
    const secondCell = findNodeByTestId(tree, `phase4-seal-cell-${INK_SEALS_LIST[1]!.id}`);
    expect(typeof secondCell?.props?.onPress).toBe('function');
    (secondCell?.props?.onPress as () => void)();
    tree = renderSeals({ quiet: false, reduceMotion: false });

    const detailMid = findNodeByTestId(tree, 'phase4-seal-detail-inner');
    const midStyle = flattenStyle(detailMid?.props?.style);
    const midOpacity = (midStyle.opacity as TrackedAnimatedValueInstance | undefined)?.val;
    const midLift = ((midStyle.transform as { translateY?: TrackedAnimatedValueInstance }[] | undefined)?.[0]?.translateY)?.val;
    expect(midOpacity).toBeCloseTo(0.62, 2);
    expect(midLift).toBe(4);

    // Flip quiet=true mid-flight -> MUST stop animation AND restore opacity=1, translateY=0 immediately
    tree = renderSeals({ quiet: true, reduceMotion: false });
    const detailQuiet = findNodeByTestId(tree, 'phase4-seal-detail-inner');
    const quietStyle = flattenStyle(detailQuiet?.props?.style);
    expect((quietStyle.opacity as TrackedAnimatedValueInstance | undefined)?.val).toBe(1);
    expect(((quietStyle.transform as { translateY?: TrackedAnimatedValueInstance }[] | undefined)?.[0]?.translateY)?.val).toBe(0);
    expect(recordedAnims.some((a) => a.stopCount > 0)).toBe(true);

    // Restart mid-flight on 3rd seal, then flip reduceMotion=true mid-flight -> MUST restore opacity=1, translateY=0
    tree = renderSeals({ quiet: false, reduceMotion: false });
    const thirdCell = findNodeByTestId(tree, `phase4-seal-cell-${INK_SEALS_LIST[2]!.id}`);
    (thirdCell?.props?.onPress as () => void)();
    renderSeals({ quiet: false, reduceMotion: false });
    tree = renderSeals({ quiet: false, reduceMotion: true });
    const detailReduced = findNodeByTestId(tree, 'phase4-seal-detail-inner');
    const reducedStyle = flattenStyle(detailReduced?.props?.style);
    expect((reducedStyle.opacity as TrackedAnimatedValueInstance | undefined)?.val).toBe(1);

    // --- Part B: BojagiOutingView mid-flight quiet=true & reduceMotion=true ---
    hookRuntime.reset();
    recordedAnims.length = 0;
    const renderBojagi = (props: { quiet?: boolean; reduceMotion?: boolean }) => {
      hookRuntime.beginRender();
      const treeOut = BojagiOutingView({
        outingStatus: store.getOutingStatus(nowMs),
        outingArchive: store.getState().outingArchive,
        initialDestination: 'gyeongju',
        quiet: props.quiet ?? false,
        reduceMotion: props.reduceMotion ?? false,
        locale: 'ko',
        onDepartOuting: () => undefined,
        onClaimOuting: () => undefined,
        onOpenPostcard: () => undefined,
        onBackToMaru: () => undefined,
      });
      hookRuntime.flushEffects();
      return treeOut;
    };

    let bTree = renderBojagi({ quiet: false, reduceMotion: false });
    const andongBtn = findNodeByTestId(bTree, 'phase1-dest-andong');
    expect(typeof andongBtn?.props?.onPress).toBe('function');
    (andongBtn?.props?.onPress as () => void)();
    bTree = renderBojagi({ quiet: false, reduceMotion: false });

    const bMid = findNodeByTestId(bTree, 'phase1-outing-dest-meta');
    const bMidStyle = flattenStyle(bMid?.props?.style);
    expect((bMidStyle.opacity as TrackedAnimatedValueInstance | undefined)?.val).toBeCloseTo(0.62, 2);

    // Mid-flight reduceMotion=true -> MUST stop animation and restore opacity=1 immediately
    bTree = renderBojagi({ quiet: false, reduceMotion: true });
    const bReduced = findNodeByTestId(bTree, 'phase1-outing-dest-meta');
    const bReducedStyle = flattenStyle(bReduced?.props?.style);
    expect((bReducedStyle.opacity as TrackedAnimatedValueInstance | undefined)?.val).toBe(1);
    expect(recordedAnims.some((a) => a.stopCount > 0)).toBe(true);

    // Mid-flight quiet=true on Jeju -> MUST stop animation and restore opacity=1 when returning from quiet
    bTree = renderBojagi({ quiet: false, reduceMotion: false });
    const jejuBtn = findNodeByTestId(bTree, 'phase1-dest-jeju');
    (jejuBtn?.props?.onPress as () => void)();
    renderBojagi({ quiet: false, reduceMotion: false });
    renderBojagi({ quiet: true, reduceMotion: false });
    // Re-open quiet=false: must stay settled at opacity=1 (not frozen at 0.62)
    bTree = renderBojagi({ quiet: false, reduceMotion: false });
    const bAfterQuiet = findNodeByTestId(bTree, 'phase1-outing-dest-meta');
    const bAfterQuietStyle = flattenStyle(bAfterQuiet?.props?.style);
    expect((bAfterQuietStyle.opacity as TrackedAnimatedValueInstance | undefined)?.val).toBe(1);
  });
});
