// Mongmangi v4.1 Stage 1A — Fail-Before-Fix TDD Suite
// Note: Lives under apps/mobile/src/ so zero raw Hangul literals and zero raw JSX Latin text literals are used (i18n-static compliant).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const capturedCanvasPointerEvents: Array<string | undefined> = [];
const capturedGradients: Array<{ colors: readonly string[]; positions?: readonly number[] }> = [];
const cancelCalls: unknown[] = [];
const timingCalls: Array<{ toValue: unknown; config?: unknown }> = [];
const springCalls: Array<{ toValue: unknown; config?: unknown }> = [];
const repeatCalls: Array<{ reps: number; reverse: boolean }> = [];

vi.mock('../ui/v4/skiaRuntimeSafe', () => ({
  getSkiaRuntime: () => ({
    Canvas: ({ children, style, pointerEvents, ...rest }: Record<string, unknown>) => {
      capturedCanvasPointerEvents.push(pointerEvents as string | undefined);
      return React.createElement(
        'div',
        {
          'data-skia': 'canvas',
          'data-pointer-events': pointerEvents !== undefined ? String(pointerEvents) : undefined,
          'data-testid': rest.testID as string | undefined,
          style: style as React.CSSProperties,
        },
        children as React.ReactNode,
      );
    },
    Rect: ({ children, width, height }: Record<string, unknown>) =>
      React.createElement(
        'div',
        {
          'data-skia': 'rect',
          'data-width': String(width ?? ''),
          'data-height': String(height ?? ''),
        },
        children as React.ReactNode,
      ),
    LinearGradient: ({ colors, positions }: Record<string, unknown>) => {
      capturedGradients.push({
        colors: (colors as string[]) ?? [],
        positions: positions as number[] | undefined,
      });
      return React.createElement('div', {
        'data-skia': 'linear-gradient',
        'data-stop-count': String(((colors as string[]) ?? []).length),
      });
    },
    Path: ({ path: d, color }: Record<string, unknown>) =>
      React.createElement('div', {
        'data-skia': 'path',
        'data-path-len': String(String(d ?? '').length),
        'data-color': String(color ?? ''),
      }),
    vec: (x: number, y: number) => ({ x, y }),
  }),
}));

vi.mock('../ui/motion/reanimatedSafe', () => {
  const ReanimatedView = ({ children, style, testID }: Record<string, unknown>) => {
    const flat = Array.isArray(style)
      ? Object.assign({}, ...style.filter(Boolean))
      : (style ?? {});
    const f = flat as Record<string, unknown>;
    return React.createElement(
      'div',
      {
        'data-reanimated': 'view',
        'data-testid': testID as string | undefined,
        'data-elevation': f.elevation !== undefined ? String(f.elevation) : undefined,
        'data-transform': f.transform !== undefined ? JSON.stringify(f.transform) : undefined,
      },
      children as React.ReactNode,
    );
  };
  return {
    REANIMATED_RUNTIME_AVAILABLE: true,
    ReanimatedView,
    useSafeSharedValue: <T,>(initial: T) => ({ value: initial }),
    useSafeAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
    safeWithSpring: <T,>(toValue: T, config?: unknown) => {
      springCalls.push({ toValue, config });
      return toValue;
    },
    safeWithTiming: <T,>(toValue: T, config?: unknown) => {
      timingCalls.push({ toValue, config });
      return toValue;
    },
    safeWithRepeat: <T,>(anim: T, reps = -1, reverse = true) => {
      repeatCalls.push({ reps, reverse });
      return anim;
    },
    safeCancelAnimation: (sv: unknown) => {
      cancelCalls.push(sv);
    },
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
    ({ children, testID, style, source, resizeMode, ...rest }: Record<string, unknown>) => {
      const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
      const flat = flatten(resolvedStyle);
      const srcObj = source as { uri?: string } | undefined;
      return React.createElement(
        tag,
        {
          'data-testid': testID as string | undefined,
          'data-src': srcObj?.uri ?? (typeof source === 'number' ? String(source) : undefined),
          'data-resize-mode': resizeMode !== undefined ? String(resizeMode) : undefined,
          'data-width': flat.width !== undefined ? String(flat.width) : undefined,
          'data-height': flat.height !== undefined ? String(flat.height) : undefined,
          'data-left': flat.left !== undefined ? String(flat.left) : undefined,
          'data-top': flat.top !== undefined ? String(flat.top) : undefined,
          'data-elevation': flat.elevation !== undefined ? String(flat.elevation) : undefined,
          'aria-label': rest.accessibilityLabel as string | undefined,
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
    Animated: {
      Value: MockAnimatedValue,
      View: renderEl('div'),
      timing: noopAnim,
      spring: noopAnim,
      delay: noopAnim,
      sequence: noopAnim,
      parallel: noopAnim,
      loop: noopAnim,
    },
    BackHandler: { addEventListener: vi.fn(() => ({ remove: vi.fn() })) },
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
    Image: Object.assign(renderEl('img'), {
      resolveAssetSource: () => ({ uri: 'mock://asset' }),
      prefetch: vi.fn().mockResolvedValue(true),
    }),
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
    useWindowDimensions: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }),
  };
});

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 28, right: 0, bottom: 24, left: 0 }),
}));

vi.mock('../feedback/haptics', () => ({
  triggerHaptic: vi.fn(),
}));

vi.mock('../render/reduceMotion', () => ({
  isReduceMotion: () => false,
  useReduceMotion: () => false,
}));

vi.mock('../ui/type', () => ({
  KText: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    React.createElement('span', { 'data-testid': testID }, children),
  SANS: 'Pretendard',
  SERIF: 'GowunBatang',
  track: { serif: (s: number) => s * 0.04, sans: 0 },
}));

vi.mock('../screens/phase1/phase1Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../screens/phase1/phase1Assets')>();
  return {
    ...actual,
    getPhase1SceneSource: (id: string) => ({ uri: `mock://phase1/${id}` }),
    getOutingPostcardImage: (dest: string) => ({ uri: `mock://postcard/${dest}` }),
  };
});

vi.mock('../screens/phase2/phase2Assets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../screens/phase2/phase2Assets')>();
  return {
    ...actual,
    getPhase2SceneSource: (id: string) => ({ uri: `mock://phase2/${id}` }),
  };
});

vi.mock('../ui/motion/dioramaR4Assets', () => ({
  R4_DIORAMA_DIMENSIONS: { width: 1280, height: 720 },
  getR4DioramaAssetSource: (id: string) => ({ uri: `mock://diorama-r4/${id}` }),
  getR4DioramaStageLayers: (stageId: string) => [
    { source: { uri: `mock://diorama-r4/${stageId}/bg` }, depth: 0 },
    { source: { uri: `mock://diorama-r4/${stageId}/mg` }, depth: 0.5 },
    { source: { uri: `mock://diorama-r4/${stageId}/fg` }, depth: 1 },
  ],
  getR4MacroArtSource: (id: string) => ({ uri: `mock://diorama-r4/macro/${id}` }),
  resolvePhaseBPostcardSource: (dest: string) => ({ uri: `mock://diorama-r4/postcard/${dest}` }),
  resolvePhaseBFriendFriezeSource: () => ({ uri: 'mock://diorama-r4/frieze' }),
  prefetchR4DioramaAssets: () => undefined,
}));

import {
  MIDS_COLORS,
  MIDS_ELEVATION,
  MIDS_ELEVATION_BY_THEME,
  scanMidsDriftSource,
} from '../design-system';
import { DEFAULT_META, __configureForTest, boot, setMeta } from '../game/store';
import {
  DEFAULT_LANGUAGE_PREF,
  __setDeviceTagForTest,
  getLanguagePref,
  getLocale,
  setLanguagePref,
  t,
  tIn,
} from '../i18n';
import { createPhase1RaisingStore, evaluateNightWhisperSafety } from '../raising';
import { BojagiOutingView } from '../screens/phase1/BojagiOutingView';
import { InkSealAlbumSheet } from '../screens/phase1/InkSealAlbumSheet';
import { MaruHomeView } from '../screens/phase1/MaruHomeView';
import { SeosilDrawerSheet } from '../screens/phase1/SeosilDrawerSheet';
import { NightHanjiSlumberView } from '../screens/phase2/NightHanjiSlumberView';
import { NightInkstoneRitualView } from '../screens/phase2/NightInkstoneRitualView';
import {
  DIORAMA_BREATH_SCALE_DELTA,
  DIORAMA_MAX_PARALLAX_DP,
  DioramaStageHost,
  clampParallaxOffset,
  computeFocalCoverFrame,
} from '../ui/motion/DioramaStageHost';
import {
  DIORAMA_MAX_BREATH_HZ,
  DIORAMA_R4_BREATH_HZ,
  DIORAMA_STAGE_IDS,
  MOTION_ASSET_MANIFEST,
  PHASE_B_SWAP_MANIFEST,
  resolveMotionStageSlot,
} from '../ui/motion/MotionAssetManifest';
import { MONGMANG_OSS_ICON_NAMES, MONGMANG_OSS_ICON_PATHS } from '../ui/v4/MongmangOssIcons';
import { SmoothScrimGradient, buildSmoothScrimStops } from '../ui/v4/SmoothScrimGradient';

const MOBILE_ROOT = path.resolve(__dirname, '../..');
const MOBILE_SRC = path.resolve(__dirname, '..');
const HANGUL_RE = /[\uAC00-\uD7A3]/;

function createMemKV() {
  const map = new Map<string, string>();
  return {
    getString: (k: string) => map.get(k),
    set: (k: string, v: string) => {
      map.set(k, v);
    },
    remove: (k: string) => {
      map.delete(k);
    },
  };
}

describe('Mongmangi v4.1 Stage 1A — Axis 1: Korean (ko-KR) Default Locale Guarantee', () => {
  afterEach(() => {
    __setDeviceTagForTest('ko-KR');
    setLanguagePref('ko');
  });

  it('defaults to Korean (ko) on fresh cold boot even when Android device locale is en-US', () => {
    expect(DEFAULT_LANGUAGE_PREF).toBe('ko');
    expect(DEFAULT_META.lang).toBe('ko');

    const kv = createMemKV();
    __setDeviceTagForTest('en-US');
    __configureForTest({ kv, now: () => Date.UTC(2027, 0, 2, 0, 30, 0) });
    boot();

    expect(getLanguagePref()).toBe('ko');
    expect(getLocale()).toBe('ko');
    expect(t('phase1.maru.seosilBtn')).toBe(tIn('ko', 'phase1.maru.seosilBtn'));
    expect(HANGUL_RE.test(t('phase1.maru.seosilBtn'))).toBe(true);
  });

  it('preserves explicit user switch to English (en) across reboot, and switches back to Korean cleanly', () => {
    const kv = createMemKV();
    __setDeviceTagForTest('en-US');
    __configureForTest({ kv, now: () => Date.UTC(2027, 0, 2, 0, 30, 0) });
    boot();
    expect(getLocale()).toBe('ko');

    setMeta({ lang: 'en' });
    expect(getLanguagePref()).toBe('en');
    expect(getLocale()).toBe('en');
    expect(t('phase1.maru.seosilBtn')).toBe(tIn('en', 'phase1.maru.seosilBtn'));
    expect(HANGUL_RE.test(t('phase1.maru.seosilBtn'))).toBe(false);

    // Reboot with same KV storage: explicit 'en' preference persists
    __configureForTest({ kv, now: () => Date.UTC(2027, 0, 2, 1, 0, 0) });
    boot();
    expect(getLanguagePref()).toBe('en');
    expect(getLocale()).toBe('en');

    // Explicit switch back to 'ko' persists
    setMeta({ lang: 'ko' });
    __configureForTest({ kv, now: () => Date.UTC(2027, 0, 2, 1, 10, 0) });
    boot();
    expect(getLanguagePref()).toBe('ko');
    expect(getLocale()).toBe('ko');

    // Explicit 'system' still honors device tag
    setMeta({ lang: 'system' });
    expect(getLocale()).toBe('en');
  });
});

describe('Mongmangi v4.1 Stage 1A — Axis 2: Real R4 Wool-Felt Diorama Assets & Phase B Single-Manifest Swap', () => {
  it('bundles all 6 mobile-optimized R4 real 3D wool-felt WebP assets under apps/mobile/assets/diorama-r4/', () => {
    const expectedFiles = [
      'r4-hanok-attic-hero.webp',
      'r4-macro-mongmangi.webp',
      'r4-macro-tangerine-seal.webp',
      'r4-attic-bg.webp',
      'r4-mongmangi-mg.webp',
      'r4-soban-fg.webp',
    ] as const;

    for (const file of expectedFiles) {
      const fullPath = path.join(MOBILE_ROOT, 'assets/diorama-r4', file);
      expect(existsSync(fullPath), `${file} exists`).toBe(true);
      const size = statSync(fullPath).size;
      expect(size, `${file} non-trivial WebP`).toBeGreaterThan(10_000);
      const header = readFileSync(fullPath).subarray(0, 12).toString('ascii');
      expect(header.startsWith('RIFF'), `${file} RIFF header`).toBe(true);
      expect(header.slice(8, 12), `${file} WEBP signature`).toBe('WEBP');
    }
  });

  it('activates all 5 MotionAssetManifest stages into approved layered-diorama mode (<=0.35Hz) with Phase B 1-swap registry', () => {
    expect(DIORAMA_R4_BREATH_HZ).toBeLessThanOrEqual(0.35);
    expect(DIORAMA_R4_BREATH_HZ).toBeLessThanOrEqual(DIORAMA_MAX_BREATH_HZ);

    for (const stageId of DIORAMA_STAGE_IDS) {
      const slot = MOTION_ASSET_MANIFEST[stageId];
      expect(slot.approvalStatus, `${stageId} approved`).toBe('approved');
      expect(slot.activeKind, `${stageId} layered-diorama`).toBe('layered-diorama');
      expect(slot.assetPackTier).toBe('r4-wool-felt-floor');
      expect(slot.maxBreathHz).toBeLessThanOrEqual(0.35);
      expect(slot.focalPoint.x).toBeGreaterThan(0);
      expect(slot.focalPoint.x).toBeLessThan(1);
      expect(slot.focalPoint.y).toBeGreaterThan(0);
      expect(slot.focalPoint.y).toBeLessThan(1);
      expect(slot.phaseBAssetSlot.length).toBeGreaterThan(0);
    }

    // Phase B full-pack swap registry covers 3-time hanok attic, seal macro, 5 friends, and 3 bojagi 9:16 postcards
    expect(Object.keys(PHASE_B_SWAP_MANIFEST.atticByTime)).toEqual(['morning', 'sunset', 'night']);
    expect(PHASE_B_SWAP_MANIFEST.sealCraft.walnutWaxSealSlot).toBeTruthy();
    expect(Object.keys(PHASE_B_SWAP_MANIFEST.friendPortraits)).toHaveLength(5);
    expect(Object.keys(PHASE_B_SWAP_MANIFEST.bojagiPostcards)).toEqual(['gyeongju', 'andong', 'jeju']);

    // Fail-closed safety preserved when approvalStatus is overridden to pending
    const failClosed = resolveMotionStageSlot('maru-day', {
      approvalStatus: 'pending-hero-proof-approval',
      activeKind: 'layered-diorama',
    });
    expect(failClosed.resolvedKind).toBe('static-art');
  });

  it('computes distortion-free portrait cover framing centered on Mongmangi focal point for Galaxy S25 (1080x2340)', () => {
    const frame = computeFocalCoverFrame(390, 844, 1280, 720, { x: 0.395, y: 0.5 });
    expect(frame.height).toBeCloseTo(844, 1);
    expect(frame.width / frame.height).toBeCloseTo(1280 / 720, 3);
    // Focal point x=0.395 lands right at viewport center (195dp)
    const focalScreenX = frame.left + frame.width * 0.395;
    expect(focalScreenX).toBeCloseTo(195, 1);
    // Cover invariant: completely covers viewport with zero uncovered margins
    expect(frame.left).toBeLessThanOrEqual(0);
    expect(frame.left + frame.width).toBeGreaterThanOrEqual(390);
    expect(frame.top).toBeLessThanOrEqual(0);
    expect(frame.top + frame.height).toBeGreaterThanOrEqual(844);
  });

  it('binds real R4 layered diorama in MaruHomeView, NightHanjiSlumberView, BojagiOutingView and walnut+wax seal macro in InkSealAlbumSheet', () => {
    setLanguagePref('ko');
    const nowMs = Date.UTC(2027, 0, 2, 1, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    store.dispatch({ type: 'enterMaru', nowMs, weather: 'clear' });

    const maruHtml = renderToStaticMarkup(
      React.createElement(MaruHomeView, {
        growth: store.getGrowth(),
        teaAroma: 1,
        heartWarmth: 2,
        dayVisits: store.getDayVisits(nowMs),
        outingStatus: store.getOutingStatus(nowMs),
        activeReactionLine: null,
        weatherMood: 'clear',
        themeMode: 'light',
        locale: 'ko',
        onOpenRefreshment: () => undefined,
        onOpenCare: () => undefined,
        onOpenOuting: () => undefined,
        onOpenGrowth: () => undefined,
        onOpenNightRitual: () => undefined,
        onOpenSeosil: () => undefined,
        onGreetVisitor: () => undefined,
      }),
    );
    expect(maruHtml).toContain('data-testid="v4-stage-maru-home-layer-0"');
    expect(maruHtml).toContain('data-testid="v4-stage-maru-home-layer-1"');
    expect(maruHtml).toContain('data-testid="v4-stage-maru-home-layer-2"');
    expect(maruHtml).toContain('mock://diorama-r4/maru-day/mg');

    const slumberHtml = renderToStaticMarkup(
      React.createElement(NightHanjiSlumberView, {
        raisingState: store.getState(),
        entry: {
          dateKey: '2027-01-02',
          stoneId: 'celadon',
          grindStrokes: 2,
          whisperText: '',
          ambientId: 'quiet',
          linkedFriendId: null,
          linkedDestinationId: null,
          createdAtMs: nowMs,
        },
        themeMode: 'dark',
        locale: 'ko',
        onSelectAmbient: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(slumberHtml).toContain('data-testid="v4-stage-night-slumber-layer-0"');
    expect(slumberHtml).toContain('mock://diorama-r4/maru-night/mg');

    const bojagiHtml = renderToStaticMarkup(
      React.createElement(BojagiOutingView, {
        outingStatus: store.getOutingStatus(nowMs),
        outingArchive: store.getState().outingArchive,
        themeMode: 'light',
        locale: 'ko',
        onDepartOuting: () => undefined,
        onClaimOuting: () => undefined,
        onOpenPostcard: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(bojagiHtml).toContain('data-testid="v4-stage-bojagi-outing-layer-0"');

    const sealsHtml = renderToStaticMarkup(
      React.createElement(InkSealAlbumSheet, {
        embedded: true,
        inkSeals: store.getState().inkSeals,
        locale: 'ko',
        themeMode: 'light',
        onBackToMaru: () => undefined,
      }),
    );
    expect(sealsHtml).toContain('data-testid="v41-seal-craft-vignette"');
    expect(sealsHtml).toContain('mock://diorama-r4/macro/macro_tangerine_seal');

    const seosilHtml = renderToStaticMarkup(
      React.createElement(SeosilDrawerSheet, {
        initialTab: 'seals',
        raisingState: store.getState(),
        growth: store.getGrowth(),
        nightEntries: [],
        nowMs,
        tzOffsetMin: 540,
        weatherMood: 'clear',
        unlockedSealCount: 1,
        totalSealCount: 12,
        themeMode: 'light',
        locale: 'ko',
        onSwitchSeasonalBranch: () => undefined,
        onGreetVisitor: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(seosilHtml).toContain('data-testid="v41-seal-craft-vignette"');
  });
});

describe('Mongmangi v4.1 Stage 1A — Axis 3: Reanimated Breath/Parallax, Skia Safety, Elevation-0 & K3 109', () => {
  beforeEach(() => {
    capturedCanvasPointerEvents.length = 0;
    capturedGradients.length = 0;
    cancelCalls.length = 0;
    timingCalls.length = 0;
    springCalls.length = 0;
    repeatCalls.length = 0;
  });

  it('enforces breathing scale <= 1.012, parallax clamped to +-4dp, and immediate 0ms halt under reduceMotion / quietRestMode / crisisHalted', () => {
    expect(DIORAMA_BREATH_SCALE_DELTA).toBeCloseTo(0.012, 4);
    expect(DIORAMA_MAX_PARALLAX_DP).toBe(4);
    expect(clampParallaxOffset(25)).toBe(4);
    expect(clampParallaxOffset(-18)).toBe(-4);
    expect(clampParallaxOffset(Number.NaN)).toBe(0);
    expect(clampParallaxOffset(2.5)).toBe(2.5);

    const layers = [
      { source: { uri: 'mock://bg' }, depth: 0 },
      { source: { uri: 'mock://mg' }, depth: 0.5 },
      { source: { uri: 'mock://fg' }, depth: 1 },
    ];

    const activeHtml = renderToStaticMarkup(
      React.createElement(DioramaStageHost, {
        stageId: 'maru-day',
        staticSource: { uri: 'mock://fallback' },
        layeredSources: layers,
        parallaxOffset: { x: 10, y: -12 },
        testID: 'v41-stage-active',
      }),
    );
    expect(activeHtml).toContain('data-testid="v41-stage-active-layer-0"');
    expect(activeHtml).toContain('data-testid="v41-stage-active-layer-1"');
    expect(activeHtml).toContain('data-testid="v41-stage-active-layer-2"');

    // Source verification: reduceMotion / quietRestMode / crisisHalted immediately call safeCancelAnimation on breath + parallax
    const hostSrc = readFileSync(path.join(MOBILE_SRC, 'ui/motion/DioramaStageHost.tsx'), 'utf8');
    expect(hostSrc).toContain('safeCancelAnimation(breathProgress)');
    expect(hostSrc).toContain('safeCancelAnimation(parallaxX)');
    expect(hostSrc).toContain('safeCancelAnimation(parallaxY)');

    // Halted flags must zero out motion transforms immediately on initial render
    for (const flags of [
      { reduceMotion: true, quietRestMode: false, crisisHalted: false },
      { reduceMotion: false, quietRestMode: true, crisisHalted: false },
      { reduceMotion: false, quietRestMode: false, crisisHalted: true },
    ]) {
      const haltedHtml = renderToStaticMarkup(
        React.createElement(DioramaStageHost, {
          stageId: 'maru-day',
          staticSource: { uri: 'mock://fallback' },
          layeredSources: layers,
          parallaxOffset: { x: 4, y: 4 },
          testID: 'v41-stage-halted',
          ...flags,
        }),
      );
      expect(haltedHtml).toContain('data-testid="v41-stage-halted-layer-1"');
      expect(haltedHtml).not.toContain('"translateX":4');
    }
  });

  it('preserves SmoothScrimGradient (>=16 stops, #181310 Cozy Attic Night, 0 cold slate), 40/40 CanvasKit Phosphor paths, elevation 0, and K3 109 0ms guard', async () => {
    const stops = buildSmoothScrimStops({
      color: MIDS_COLORS.dark.surface.nightStatusBarScrim.hex,
      fromOpacity: 0.94,
      toOpacity: 0,
      stopCount: 16,
    });
    expect(stops.length).toBeGreaterThanOrEqual(16);
    for (const s of stops) {
      expect(s.color).toContain('rgba(24, 19, 16,');
      expect(s.color).not.toContain('rgba(18, 24, 38');
    }

    const scrimHtml = renderToStaticMarkup(
      React.createElement(SmoothScrimGradient, {
        color: MIDS_COLORS.dark.surface.nightStatusBarScrim.hex,
        fromOpacity: 0.92,
        toOpacity: 0,
        width: 390,
        height: 160,
        testID: 'v41-scrim-check',
      }),
    );
    expect(scrimHtml).toContain('data-pointer-events="none"');
    expect(capturedCanvasPointerEvents.every((pe) => pe === 'none')).toBe(true);

    // 40/40 CanvasKit Phosphor paths
    const CanvasKitInit = createRequire(import.meta.url)('canvaskit-wasm') as () => Promise<{
      Path: {
        MakeFromSVGString: (d: string) => {
          isEmpty: () => boolean;
          delete: () => void;
        } | null;
      };
    }>;
    const ck = await CanvasKitInit();
    let count = 0;
    for (const name of MONGMANG_OSS_ICON_NAMES) {
      for (const w of ['regular', 'fill'] as const) {
        const p = ck.Path.MakeFromSVGString(MONGMANG_OSS_ICON_PATHS[name][w]);
        expect(p, `${name}.${w}`).not.toBeNull();
        expect(p!.isEmpty(), `${name}.${w}`).toBe(false);
        p!.delete();
        count += 1;
      }
    }
    expect(count).toBe(40);

    // Android elevation === 0 everywhere
    expect(MIDS_ELEVATION.paper.elevation).toBe(0);
    expect(MIDS_ELEVATION.dock.elevation).toBe(0);
    expect(MIDS_ELEVATION.overlay.elevation).toBe(0);
    for (const mode of ['light', 'dark'] as const) {
      for (const val of Object.values(MIDS_ELEVATION_BY_THEME[mode])) {
        expect(val.elevation).toBe(0);
      }
    }

    // K3 109 synchronous 0ms crisis safety + halted NightInkstoneRitualView
    const crisisEval = evaluateNightWhisperSafety('\uC8FD\uACE0 \uC2F6\uC5B4');
    expect(crisisEval.triggered).toBe(true);

    const nowMs = Date.UTC(2027, 0, 2, 14, 0, 0);
    const store = createPhase1RaisingStore({ storage: createMemKV(), now: () => nowMs });
    const k3Html = renderToStaticMarkup(
      React.createElement(NightInkstoneRitualView, {
        raisingState: store.getState(),
        selectedStone: 'celadon',
        initialShowK3: true,
        themeMode: 'dark',
        locale: 'ko',
        onSelectStone: () => undefined,
        onCompleteRitual: () => undefined,
        onBackToMaru: () => undefined,
      }),
    );
    expect(k3Html).toContain('109');
    expect(k3Html).toContain('data-testid="phase2-k3-safety-card"');
    expect(k3Html).toContain('data-testid="phase2-k3-call-109"');
  });

  it('maintains 0 MIDS design/motion drift violations on all new and modified v4.1 motion files', () => {
    const files = [
      'ui/motion/MotionAssetManifest.ts',
      'ui/motion/DioramaStageHost.tsx',
      'ui/motion/dioramaR4Assets.ts',
    ] as const;
    for (const rel of files) {
      const src = readFileSync(path.join(MOBILE_SRC, rel), 'utf8');
      const violations = scanMidsDriftSource(rel, src, {
        allowColorTokensFile: false,
        allowMotionTokensFile: false,
        checkLegacyPalette: true,
      });
      expect(violations, `${rel} drift violations`).toEqual([]);
    }
  });
});
